import { BUSINESS_NAME, SITE } from "./site";

/**
 * Policy text. Written to match what the app does today (no payments through
 * the platform, data in Supabase, push alerts through Expo and Firebase).
 * Have a lawyer review it before launch, and update it when the app changes.
 */
export interface Policy {
  title: string;
  intro: string;
  sections: { heading: string; body: (string | string[])[] }[];
}

const CONTACT = SITE.email
  ? `Write to ${SITE.email} or use the contact page.`
  : "Use the contact page on this website.";

const GRIEVANCE = SITE.grievanceOfficer
  ? `Our Grievance Officer is ${SITE.grievanceOfficer}. ${CONTACT}`
  : CONTACT;

export const POLICIES: Record<string, Policy> = {
  terms: {
    title: "Terms of use",
    intro: `These terms are the agreement between you and ${BUSINESS_NAME} ("MehfilAdda", "we") when you use our website or app.`,
    sections: [
      {
        heading: "What MehfilAdda does",
        body: [
          "MehfilAdda is a place for event hosts to find performing artists, and for artists to be found. We provide profiles, search, booking requests, chat, reviews and SOS alerts.",
          "We are not the host's agent, the artist's employer or the organiser of any event. When a host and an artist confirm a booking, the agreement is between the two of them.",
        ],
      },
      {
        heading: "Your account",
        body: [
          "You must be at least 18 to create an account. Give accurate details, keep your password private and tell us if you think someone else has used your account.",
          "One person or business should not run several accounts to mislead others or to get around a suspension.",
        ],
      },
      {
        heading: "Bookings",
        body: [
          "A request becomes a booking only when it is confirmed in the app. Before confirming, both sides should agree the date, venue, set length, fee, travel, sound and any advance.",
          "Keep important details in the app's chat. It is the clearest record if there is a disagreement later.",
        ],
      },
      {
        heading: "Fees and payment",
        body: [
          "Fees are set by artists and agreed with hosts. Payment is made directly between them. MehfilAdda does not collect, hold or refund event payments at present.",
          "Marking an advance as paid in the app is a note for both sides. It is not proof that money has moved.",
          "Each side is responsible for its own taxes and invoices.",
        ],
      },
      {
        heading: "SOS alerts",
        body: [
          "An SOS alert tells artists who are on standby that a host needs a replacement. The first artist to accept is given the slot. We cannot guarantee that anyone will accept, or how quickly.",
          "Only send an SOS for a real event, with a real venue and an offer you intend to pay.",
        ],
      },
      {
        heading: "What you post",
        body: [
          "You keep ownership of the photos, videos and text you add. You allow us to store, show and resize them so that MehfilAdda can work and be promoted.",
          "Only post what you have the right to use, including music and other people's images. We may remove anything that breaks the law or our community guidelines.",
        ],
      },
      {
        heading: "Verified badges and reviews",
        body: [
          "A verified badge means we have carried out checks on a profile. It is not a guarantee of quality, conduct or attendance.",
          "Reviews are the opinions of the hosts who wrote them.",
        ],
      },
      {
        heading: "Suspension and closing an account",
        body: [
          "You can stop using MehfilAdda at any time and delete your account in the app, under Profile. We may limit or close accounts that break these terms or put others at risk.",
        ],
      },
      {
        heading: "Our responsibility",
        body: [
          "We work to keep the service running and accurate, but it is provided as it is, and it may sometimes be unavailable.",
          "To the extent the law allows, we are not responsible for an artist's performance, a host's conduct, a cancelled event, or losses arising from an agreement between users. Nothing here limits rights you have under Indian consumer law.",
        ],
      },
      {
        heading: "Law and disputes",
        body: [
          "These terms are governed by the laws of India, and courts in Punjab have jurisdiction.",
          `If something goes wrong, please give us the chance to help first. ${GRIEVANCE}`,
        ],
      },
      {
        heading: "Changes",
        body: [
          "We will update this page when these terms change, along with the date at the top. If a change matters to you as a user, we will tell you in the app.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro:
      "What we collect when you use MehfilAdda, why we need it, who can see it and how to have it removed.",
    sections: [
      {
        heading: "What we collect",
        body: [
          [
            "Account details: name, email, password (stored in encrypted form), role, city, and a phone number if you choose to add one.",
            "Artist profiles: stage name, category, bio, fees and packages, cities, photos, videos, availability and the days marked as busy.",
            "Activity: booking requests and their venue, date, fee and notes; SOS alerts; shortlists; reviews; likes, comments and saves on reels and photos; and chat messages.",
            "Verification: if an artist asks for the verified badge, a photo of their ID and a short video of them.",
            "Device token: if you allow notifications, an identifier that lets us send alerts to your phone.",
          ],
          "This website has no advertising or tracking cookies. It stores two small settings in your browser: your light or dark theme, and whether you have already seen the opening animation. The app also stores your sign-in, so you stay logged in, and your language.",
        ],
      },
      {
        heading: "How we use it",
        body: [
          [
            "To run your account, bookings, chat and alerts.",
            "To show artist profiles to hosts, and which days an artist is free.",
            "To check that artists asking for the verified badge are who they say they are.",
            "To remind both sides of a confirmed show.",
            "To send SOS alerts to artists who match the request.",
            "To deal with problems, misuse and legal obligations.",
          ],
          "We do not sell personal data.",
        ],
      },
      {
        heading: "Who can see what",
        body: [
          [
            "Artist profiles are public, including completed events (type, city, date and any review). Phone numbers are not shown to other users.",
            "A host's profile is visible to artists they have a booking with.",
            "Signed-in users can see which days an artist is busy or has a show, but not where or for whom.",
            "ID photos and verification videos can be opened only by the artist and by our team members who check them. They are never shown on a profile.",
            "Chat messages are visible to the two people in the chat.",
            "Comments on reels and photos show your name and picture to signed-in people. Everyone sees how many likes there are, not who liked. Only you see what you saved.",
            "An open SOS alert, including its venue and offer, is visible to artists.",
          ],
          "Our team may look at account content when needed to fix a fault, act on a report or meet a legal duty.",
        ],
      },
      {
        heading: "Services we rely on",
        body: [
          "We use Supabase for the database, sign-in and file storage, Vercel to host the website, and Expo and Google Firebase to deliver phone notifications. They process data for us and may store it outside India.",
          "Some sample images are loaded from Unsplash, which receives your IP address when that happens.",
        ],
      },
      {
        heading: "How long we keep it",
        body: [
          "We keep your data while your account is open. When you delete it (Profile, then Delete account), we remove your profile, bookings, reviews, chats and uploads, except records we must keep by law or need for an open dispute.",
          "ID photos and verification videos are deleted once we have checked them. We keep only the result.",
        ],
      },
      {
        heading: "Your choices",
        body: [
          "You can edit your profile in the app and turn notifications off in your phone's settings. You can delete your account in the app, ask us for a copy of your data or a correction, and withdraw consent at any time.",
          `${CONTACT} We may ask you to confirm that the account is yours.`,
        ],
      },
      {
        heading: "Children",
        body: [
          "MehfilAdda is for people aged 18 and over. If you believe a child has created an account, tell us and we will remove it.",
        ],
      },
      {
        heading: "Security",
        body: [
          "Data is encrypted in transit, and database rules limit each account to the records it should see. No system is perfectly secure, so use a password you do not use elsewhere.",
        ],
      },
      { heading: "Complaints", body: [GRIEVANCE] },
    ],
  },
  cancellations: {
    title: "Cancellations and refunds",
    intro:
      "Hosts pay artists directly, so refunds are settled between them. This is how to cancel, and what we expect from both sides.",
    sections: [
      {
        heading: "MehfilAdda does not hold your money",
        body: [
          "We do not take payments for events, so we cannot refund them. An advance or balance is returned by the person who received it, under the terms you agreed.",
        ],
      },
      {
        heading: "Agree these before you confirm",
        body: [
          [
            "How much the advance is, and whether any of it is returned if the event is called off.",
            "How much notice each side must give.",
            "What happens if the date or venue changes.",
            "Who pays for travel that is already booked.",
          ],
          "Write the answers in the app's chat so you both have a record.",
        ],
      },
      {
        heading: "If you are the host",
        body: [
          "Open the booking in the app and choose Cancel, then message the artist straight away. Late cancellations can cost an artist another show, so honour what you agreed about the advance.",
        ],
      },
      {
        heading: "If you are the artist",
        body: [
          "Tell the host as early as you can and cancel the booking in the app. Unless you both agreed otherwise, return any advance in full when you are the one cancelling.",
        ],
      },
      {
        heading: "If the artist cancels or does not arrive",
        body: [
          "Send an SOS from the app to reach artists on standby in your city. The replacement is a new agreement with a new fee.",
        ],
      },
      {
        heading: "If you cannot agree",
        body: [
          `Share the booking and chat with us and we will try to help you reach a fair outcome. We cannot force a refund, but we can act on accounts that repeatedly cancel or keep money they owe. ${CONTACT}`,
        ],
      },
    ],
  },
  "artist-terms": {
    title: "Artist terms",
    intro:
      "Extra terms for singers, DJs, bands, dhol players, dancers and comedians who list an act on MehfilAdda. The terms of use apply as well.",
    sections: [
      {
        heading: "Your profile",
        body: [
          "Show your own act. Reels and photos should be of you or your group performing, and your category, line-up and experience should be true.",
          "Keep your fee, packages, cities and availability up to date.",
        ],
      },
      {
        heading: "Your independence",
        body: [
          "You work for yourself. You decide which requests to accept and what to charge. MehfilAdda does not employ you or promise you a number of bookings.",
        ],
      },
      {
        heading: "When you confirm a booking",
        body: [
          [
            "Arrive on time, with the line-up and equipment you agreed.",
            "Ask for any extra charge before the event, not at the venue.",
            "Do not send someone else in your place without the host's consent.",
          ],
        ],
      },
      {
        heading: "SOS shows",
        body: [
          "Turn SOS on only when you can really travel and perform at short notice. Accepting an SOS is a firm commitment, because the host stops looking once you accept.",
        ],
      },
      {
        heading: "Fees and tax",
        body: [
          "Hosts pay you directly. MehfilAdda does not currently charge commission. If that changes we will tell you before it applies to you. You are responsible for your own taxes, permits and music licences.",
        ],
      },
      {
        heading: "Losing your listing",
        body: [
          "We may hide or remove a profile for false information, repeated no-shows, unsafe behaviour or copied media.",
        ],
      },
    ],
  },
  guidelines: {
    title: "Community guidelines",
    intro: "A good mehfil depends on the people in it. These rules apply to everyone.",
    sections: [
      {
        heading: "Be respectful",
        body: [
          "No harassment, threats, sexual remarks, or abuse based on caste, religion, gender, region, disability or anything else. This covers chat, reviews and behaviour at events.",
        ],
      },
      {
        heading: "Be honest",
        body: [
          "No fake profiles, borrowed videos, invented reviews or false SOS alerts. Review only events that took place.",
        ],
      },
      {
        heading: "Keep people safe",
        body: [
          "Hosts should provide a safe stage, sound power supply and a secure way in and out. No weapons and no celebratory firing at events booked here. Anyone may leave if they feel unsafe.",
        ],
      },
      {
        heading: "Post responsibly",
        body: [
          "Do not post nudity, content that glorifies violence or drugs, or anything you do not have the right to share.",
        ],
      },
      {
        heading: "Report a problem",
        body: [
          `${CONTACT} Include the name on the profile and what happened. If someone is in danger, call 112 first.`,
        ],
      },
    ],
  },
};
