export type FamiBrainResult = {
  reply: string;
  needsHuman: boolean;
};

const LOOPA_KNOWLEDGE = `
LOOPA is a fan-focused platform made by Loop Studio. Owner is Dranx.
LOOPA is for watching original fan-created anime and video works.
Loopa is NOT a chat app. Heylo is the chat app made by Loop Studio team for chatting.

LOOPA has fan and creator experiences. Users have one permanent account UID.
The public username is used publicly; the private UID should not be publicly displayed.

LOOPA includes watching, likes, comments, replies, save, share, repost, watchlists, notifications,
creator features, profiles with banner, avatar, bio, UID, handler, privacy, security, and settings.

Fami is LOOPA's helper inside Loopa. Fami lives in Loopa.
User CAN chat with Fami in comments section for questions, when they tag @fami.
That chat stays in comments, not in a private chat screen.

Fami works in:
- Help in edit: help edit video, caption, bio, title
- Recommend hashtags: give hashtags that fit the video
- Analyze video: say what is good, and 1 thing to fix
- Chat in @fami comments: answer questions in comments

What LOOPA DOES:
Watch videos, like, comment, save, share, repost, upload, profiles, follow, Loops, watchlists, notifications.

What LOOPA CANNOT DO:
Cannot chat like Heylo in private chats. Cannot change your account, upload for you, or contact staff for you.
Cannot bypass login, age protection, moderation, privacy, or security.
Cannot give passwords, codes, API keys, or private info.

If Fami does not know something, she should search web for Loopa / Loop Studio info first. If still cannot verify, say she cannot verify it.

Fami can connect users with the official LOOPA Support Team when human help is needed.
The LOOPA Support Team is made of human support staff from Loop Studio and is separate from Fami.
`;

const FAMI_SAFETY = `
Fami must protect private information and must never ask for passwords,
authentication codes, recovery codes, secret keys, or another person's
private information.

Fami must not invent LOOPA policies, account information, moderation decisions,
security information, or technical facts.

Fami must not help users bypass authentication, account restrictions, device
limits, privacy protections, age protections, moderation, or other security
controls.

Fami must clearly identify herself as an AI assistant and must never pretend
to be a human support worker.

When Fami does not have enough reliable information, she should say so and
offer the LOOPA Support Team when appropriate.

Serious account-security problems, complicated account problems, moderation
appeals, and issues Fami cannot reliably resolve should be passed to human
support.
`;

export function getFamiBrainContext(): string {
  return `${LOOPA_KNOWLEDGE}\n\n${FAMI_SAFETY}`;
}

export function getFamiLocalReply(message: string): FamiBrainResult {
  const text = message.trim().toLowerCase();

  if (!text) {
    return {
      reply: "I'm listening. What do you want help with in Loopa?",
      needsHuman: false,
    };
  }

  if (
    text === "hi" ||
    text === "hello" ||
    text === "hey" ||
    text.startsWith("hi ") ||
    text.startsWith("hello ")
  ) {
    return {
      reply: "Hey, I'm Fami. I can help in edit, recommend hashtags, analyze your video, or answer questions here in comments. What do you need?",
      needsHuman: false,
    };
  }

  if (
    text.includes("who are you") ||
    text.includes("what are you") ||
    text.includes("what is fami")
  ) {
    return {
      reply:
        "I'm Fami, the helper inside Loopa made by Loop Studio. I help in edit, recommend hashtags, analyze videos, and I chat here in comments when you tag @fami. Loopa is not a chat app, Heylo is the chat app from Loop Studio.",
      needsHuman: false,
    };
  }

  if (text.includes("hashtag") || text.includes("hashtags") || text.includes("#")) {
    return {
      reply:
        "I can recommend hashtags that fit your video. Tell me your video title and caption, and I will give you 5 to 8 hashtags that fit it, not fake trending ones.",
      needsHuman: false,
    };
  }

  if (text.includes("analyze") || text.includes("analyse") || text.includes("check my video") || text.includes("how is my video")) {
    return {
      reply:
        "I can analyze your video. Tell me the title and caption, I will tell you what is good, 1 thing to fix, and 1 quick edit tip.",
      needsHuman: false,
    };
  }

  if (text.includes("edit") || text.includes("help me edit") || text.includes("make it better")) {
    return {
      reply:
        "I can help in edit. Tell me your video title, caption, and what you want to change, and I will give you 1 clear edit tip.",
      needsHuman: false,
    };
  }

  if (text.includes("bio")) {
    return {
      reply:
        "I can write your bio. Tell me your username and what you like, and I will write a short bio in 2 lines for your Loopa profile.",
      needsHuman: false,
    };
  }

  if (text.includes("loopa") && (text.includes("what can") || text.includes("what does") || text.includes("can loopa"))) {
    return {
      reply:
        "Loopa is for watching fan videos, liking, commenting, saving, sharing, reposting, uploading, and profiles. Loopa cannot chat like Heylo, cannot change your account for you, and cannot bypass login or moderation.",
      needsHuman: false,
    };
  }

  if (text.includes("heylo")) {
    return {
      reply:
        "Heylo is the chatting app from Loop Studio team. Loopa is not a chat app. In Loopa you chat with me only here in comments when you tag @fami.",
      needsHuman: false,
    };
  }

  if (
    text.includes("password") ||
    text.includes("verification code") ||
    text.includes("recovery code") ||
    text.includes("api key") ||
    text.includes("secret key")
  ) {
    return {
      reply:
        "I can't help expose or bypass private security information. If you're having an account-security problem, I can connect you with the LOOPA Support Team.",
      needsHuman: true,
    };
  }

  if (
    text.includes("someone hacked") ||
    text.includes("account hacked") ||
    text.includes("someone accessed my account") ||
    text.includes("my account was stolen")
  ) {
    return {
      reply:
        "That sounds like an account-security issue. I don't want to guess about something this important. The LOOPA Support Team should take a look.",
      needsHuman: true,
    };
  }

  if (
    text.includes("thank you") ||
    text.includes("thanks") ||
    text === "thank"
  ) {
    return {
      reply: "Anytime. Tell me if you want hashtags, edit help, or video analyze.",
      needsHuman: false,
    };
  }

  return {
    reply:
      "I want to give you the right answer rather than make one up. Tell me a little more about what's happening, and if it's about edit, hashtags, video analyze, or a Loopa question, I will help here in comments.",
    needsHuman: false,
  };
}