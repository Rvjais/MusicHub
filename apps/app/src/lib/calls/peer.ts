import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { closeStream, createPeerConnection, playVoice, stopVoice } from './webrtc';

type Signal =
  | { type: 'offer' | 'answer'; sdp: string }
  | { type: 'ice'; candidate: RTCIceCandidateInit }
  | { type: 'restart' };

interface SignalRow {
  id: number;
  sender_id: string;
  payload: Signal;
}

const DIRECT_ONLY: RTCIceServer[] = [{ urls: 'stun:stun.cloudflare.com:3478' }];

/** A slow server must not use up the time allowed for connecting. */
const ICE_WAIT_MS = 8_000;

async function getIceServers(supabase: SupabaseClient, callId: string): Promise<RTCIceServer[]> {
  const { data } = await Promise.race([
    supabase.functions.invoke('call-ice', { body: { call_id: callId } }),
    new Promise<{ data: null }>((done) => setTimeout(() => done({ data: null }), ICE_WAIT_MS)),
  ]);
  const servers = (data as { iceServers?: RTCIceServer[] } | null)?.iceServers;
  return servers?.length ? servers : DIRECT_ONLY;
}

/**
 * The direct voice connection of one accepted call. The two devices find each
 * other by swapping rows in `call_signals`. Only the caller makes offers, so the
 * two sides can never talk over each other.
 */
export class VoicePeer {
  private pc: RTCPeerConnection | null = null;
  private channel: RealtimeChannel | null = null;
  private seen = new Set<number>();
  private queue: Promise<void> = Promise.resolve();
  private waitingIce: RTCIceCandidateInit[] = [];
  private retry: ReturnType<typeof setTimeout> | null = null;
  private closed = false;

  constructor(
    private readonly options: {
      supabase: SupabaseClient;
      callId: string;
      userId: string;
      isCaller: boolean;
      microphone: MediaStream;
      onConnected: () => void;
      onInterrupted: () => void;
    }
  ) {}

  async start(): Promise<void> {
    const { supabase, callId, microphone, isCaller } = this.options;
    const pc = createPeerConnection(await getIceServers(supabase, callId));
    if (this.closed) {
      pc.close();
      return;
    }
    this.pc = pc;

    pc.addEventListener('icecandidate', (event) => {
      if (event.candidate) this.send({ type: 'ice', candidate: event.candidate.toJSON() });
    });
    pc.addEventListener('track', (event) => {
      if (event.streams[0]) playVoice(event.streams[0]);
    });
    pc.addEventListener('connectionstatechange', () => this.onStateChange());
    microphone.getAudioTracks().forEach((track) => pc.addTrack(track, microphone));

    this.channel = supabase
      .channel(`call-${callId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'call_signals',
          filter: `call_id=eq.${callId}`,
        },
        (change) => this.receive(change.new as SignalRow)
      )
      .subscribe((status) => {
        // Anything the other side sent before we were listening.
        if (status === 'SUBSCRIBED') void this.catchUp();
      });

    if (isCaller) await this.makeOffer(false);
  }

  /** Also called on a timer, so a dropped live update can't stall the call. */
  async catchUp(): Promise<void> {
    // Read too early, the offer would count as seen and be lost.
    if (!this.pc) return;
    const { data } = await this.options.supabase
      .from('call_signals')
      .select('id, sender_id, payload')
      .eq('call_id', this.options.callId)
      .order('id');
    (data as SignalRow[] | null)?.forEach((row) => this.receive(row));
  }

  close(): void {
    this.closed = true;
    if (this.retry) clearTimeout(this.retry);
    if (this.channel) void this.options.supabase.removeChannel(this.channel);
    this.pc?.close();
    this.pc = null;
    closeStream(this.options.microphone);
    stopVoice();
  }

  private send(payload: Signal): void {
    if (this.closed) return;
    void this.options.supabase
      .from('call_signals')
      .insert({ call_id: this.options.callId, sender_id: this.options.userId, payload })
      .then(({ error }) => {
        if (error) console.warn('Call signal failed', error.message);
      });
  }

  private receive(row: SignalRow): void {
    if (row.sender_id === this.options.userId || this.seen.has(row.id)) return;
    this.seen.add(row.id);
    this.queue = this.queue
      .then(() => this.apply(row.payload))
      .catch((err) => console.warn('Call signal ignored', err));
  }

  private async apply(signal: Signal): Promise<void> {
    const pc = this.pc;
    if (!pc || this.closed) return;

    if (signal.type === 'ice') {
      if (pc.remoteDescription) await this.addCandidate(pc, signal.candidate);
      else this.waitingIce.push(signal.candidate);
      return;
    }
    if (signal.type === 'restart') {
      if (this.options.isCaller) await this.makeOffer(true);
      return;
    }

    await pc.setRemoteDescription({ type: signal.type, sdp: signal.sdp });
    for (const candidate of this.waitingIce.splice(0)) await this.addCandidate(pc, candidate);
    if (signal.type === 'offer') {
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.send({ type: 'answer', sdp: answer.sdp ?? '' });
    }
  }

  /** One address the device can't use must not stop the others, or the answer. */
  private async addCandidate(pc: RTCPeerConnection, candidate: RTCIceCandidateInit): Promise<void> {
    await pc.addIceCandidate(candidate).catch((err) => console.warn('Address ignored', err));
  }

  private async makeOffer(iceRestart: boolean): Promise<void> {
    const pc = this.pc;
    if (!pc || this.closed) return;
    const offer = await pc.createOffer({ iceRestart });
    await pc.setLocalDescription(offer);
    this.send({ type: 'offer', sdp: offer.sdp ?? '' });
  }

  private onStateChange(): void {
    if (this.closed || !this.pc) return;
    const state = this.pc.connectionState;
    if (state === 'connected') {
      if (this.retry) clearTimeout(this.retry);
      this.retry = null;
      this.options.onConnected();
      return;
    }
    if (state !== 'disconnected' && state !== 'failed') return;

    // Wi-Fi to mobile data, a lift, a tunnel: look for a new path.
    this.options.onInterrupted();
    if (this.retry) clearTimeout(this.retry);
    this.retry = setTimeout(
      () => {
        this.retry = null;
        if (this.closed || this.pc?.connectionState === 'connected') return;
        if (this.options.isCaller) void this.makeOffer(true).catch(() => {});
        else this.send({ type: 'restart' });
      },
      state === 'failed' ? 0 : 3000
    );
  }
}
