import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// In-memory stores
const userSelectedGroup: Record<number, number> = {};
const floodTracker: Record<string, number[]> = {};

// ─── Telegram API helpers ───

async function tgCall(method: string, body: Record<string, unknown>) {
  console.log(`[TG] ${method}`, JSON.stringify(body));
  const res = await fetch(`${TELEGRAM_API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) console.error(`[TG] Error: ${method}`, data);
  return data;
}

async function deleteMessage(chatId: number, messageId: number) {
  return tgCall("deleteMessage", { chat_id: chatId, message_id: messageId });
}

async function sendMessage(chatId: number, text: string, replyTo?: number, replyMarkup?: unknown) {
  return tgCall("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    ...(replyTo ? { reply_to_message_id: replyTo } : {}),
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

async function answerCallbackQuery(callbackQueryId: string, text?: string) {
  return tgCall("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  });
}

async function editMessageText(chatId: number, messageId: number, text: string, replyMarkup?: unknown) {
  return tgCall("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

async function isGroupAdmin(chatId: number, userId: number): Promise<boolean> {
  const res = await tgCall("getChatMember", { chat_id: chatId, user_id: userId });
  if (!res.ok) return false;
  return ["creator", "administrator"].includes(res.result?.status);
}

async function pinMessage(chatId: number, messageId: number) {
  return tgCall("pinChatMessage", { chat_id: chatId, message_id: messageId, disable_notification: true });
}

async function unpinAllMessages(chatId: number) {
  return tgCall("unpinAllChatMessages", { chat_id: chatId });
}

async function unpinMessage(chatId: number, messageId: number) {
  return tgCall("unpinChatMessage", { chat_id: chatId, message_id: messageId });
}

// ─── Helper functions ───

function getUserDisplayName(user: { username?: string; first_name?: string; last_name?: string; id: number }) {
  if (user.username) return `@${user.username}`;
  if (user.first_name) return user.first_name + (user.last_name ? ` ${user.last_name}` : "");
  if (user.last_name) return user.last_name;
  return `User ${user.id}`;
}

function extractXUsername(url: string): string | null {
  return url.match(/x\.com\/([^\/]+)\/status/)?.[1] || url.match(/twitter\.com\/([^\/]+)\/status/)?.[1] || null;
}

function isXLink(url: string): boolean {
  return /x\.com\/|twitter\.com\//.test(url);
}

function isIFormatLink(url: string): boolean {
  return /x\.com\/i\/status|twitter\.com\/i\/status/.test(url);
}

function containsLink(text: string): boolean {
  const linkPatterns = [
    /https?:\/\/[^\s]+/i,
    /t\.me\/[^\s]+/i,
    /telegram\.me\/[^\s]+/i,
    /www\.[^\s]+/i,
    /[a-zA-Z0-9-]+\.(com|org|net|io|co|me|ru|uk|de|fr|in|us|info|biz|xyz|top|site|online|link|click)\b/i,
  ];
  return linkPatterns.some((p) => p.test(text));
}

// Built-in profanity list (always active when content filter is enabled)
const BUILT_IN_BAD_WORDS = [
  "fuck", "fucking", "fucked", "fucker", "fck", "f*ck", "f**k",
  "motherfuck", "motherfucker", "motherfucking", "mf",
  "shit", "shitting", "bullshit", "sh*t", "s**t",
  "bitch", "b*tch", "b!tch", "biatch",
  "ass", "asshole", "a**hole", "arsehole",
  "dick", "d*ck", "dickhead",
  "pussy", "p*ssy",
  "cunt", "c*nt",
  "bastard", "b*stard",
  "damn", "dammit", "goddamn",
  "whore", "slut", "hoe",
  "nigga", "nigger", "n*gga", "n*gger",
  "retard", "retarded",
  "stfu", "gtfo", "wtf", "lmfao",
  "porn", "porno", "xxx", "xxxx", "nude", "nudes", "nsfw",
  "sex", "sexy", "boobs", "tits",
  "wank", "wanker", "jerk off", "jerking",
  "cum", "orgasm", "blowjob", "handjob",
];

// Crypto/bot spam keywords (always active when content filter is enabled)
const SPAM_KEYWORDS = [
  "airdrop", "free airdrop", "claim airdrop",
  "crypto bot", "trading bot", "sniper bot", "mev bot", "sandwich bot",
  "pump signal", "pump group", "crypto signal",
  "100x gem", "1000x", "moonshot",
  "presale", "pre-sale", "token launch",
  "join my group", "join our group", "join channel",
  "dm me for", "dm for", "message me for",
  "free crypto", "free token", "free nft",
  "guaranteed profit", "guaranteed return",
  "send eth", "send btc", "send usdt", "send sol",
  "wallet connect", "connect wallet",
  "mining bot", "cloud mining",
];

function containsBadContent(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  const allKeywords = [...BUILT_IN_BAD_WORDS, ...SPAM_KEYWORDS, ...keywords];
  return allKeywords.some((kw) => {
    if (kw.length <= 3) {
      const regex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      return regex.test(text);
    }
    return lower.includes(kw.toLowerCase());
  });
}

// Detect social media links (Instagram, YouTube, TikTok, Facebook, etc.)
function containsSocialMediaLink(text: string): boolean {
  const socialPatterns = [
    /instagram\.com\//i,
    /instagr\.am\//i,
    /youtube\.com\//i,
    /youtu\.be\//i,
    /tiktok\.com\//i,
    /facebook\.com\//i,
    /fb\.me\//i,
    /snapchat\.com\//i,
    /linkedin\.com\//i,
    /discord\.gg\//i,
    /discord\.com\/invite/i,
    /whatsapp\.com\//i,
    /wa\.me\//i,
    /reddit\.com\//i,
    /twitch\.tv\//i,
    /t\.me\//i,
    /telegram\.me\//i,
  ];
  return socialPatterns.some((p) => p.test(text));
}

function parseDuration(str: string): number | null {
  const match = str.match(/^(\d+)\s*(s|m|h|d|w)$/i);
  if (!match) return null;
  const num = parseInt(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 };
  return num * (multipliers[unit] || 60);
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
  return `${Math.floor(seconds / 604800)}w`;
}

function isMostlyCaps(text: string, threshold: number): boolean {
  const letters = text.replace(/[^a-zA-Z]/g, "");
  if (letters.length < 8) return false;
  const upperCount = (letters.match(/[A-Z]/g) || []).length;
  return (upperCount / letters.length) * 100 >= threshold;
}

function isWhitelistedLink(text: string, whitelist: string[]): boolean {
  if (!whitelist?.length) return false;
  return whitelist.some((domain) => text.toLowerCase().includes(domain.toLowerCase()));
}

// ─── Full command list (shared between group and DM) ───

const COMMAND_LIST =
  "🛡️ <b>IMMORTAL BOT — Command List</b>\n\n" +
  "━━━━━ <b>⚔️ Moderation</b> ━━━━━\n" +
  "/warn — Warn a user (reply) [reason]\n" +
  "/warnings — Check user warns (reply)\n" +
  "/resetwarn — Reset warns (reply)\n" +
  "/mute [time] — Mute user (reply)\n" +
  "/unmute — Unmute user (reply)\n" +
  "/ban [time] — Ban user (reply or ID)\n" +
  "/unban — Unban user (reply or ID)\n" +
  "/kick — Kick user without ban (reply)\n" +
  "/ban_id &lt;id&gt; [time] — Ban by user ID\n" +
  "/clean &lt;n&gt; — Delete last n messages\n" +
  "/purge — Delete msgs after replied msg\n" +
  "/report — Report user to admins (reply)\n\n" +
  "━━━━━ <b>📢 Utility</b> ━━━━━\n" +
  "#all — Mention everyone (works anywhere in message)\n" +
  "#admin — Mention all admins (works anywhere in message)\n" +
  "/id — Get user/chat ID (reply or self)\n" +
  "/info — Get user info (reply)\n" +
  "/pin — Pin a message (reply)\n" +
  "/unpin — Unpin a message (reply)\n" +
  "/unpinall — Unpin all messages\n\n" +
  "━━━━━ <b>⚙️ Settings</b> ━━━━━\n" +
  "/setwelcome &lt;msg&gt; — Set welcome message\n" +
  "/setgoodbye &lt;msg&gt; — Set goodbye message\n" +
  "/setwarnlimit &lt;n&gt; — Set warn limit\n\n" +
  "<i>⏱ Time formats: 30s, 5m, 1h, 1d, 1w</i>\n" +
  "<i>📝 Placeholders: {name}, {username}, {group}</i>";

// ─── Database helpers ───

async function isBotAdmin(userId: number): Promise<boolean> {
  const { data } = await supabase.from("bot_admins").select("id").eq("user_id", userId).maybeSingle();
  return !!data;
}

async function isAuthorizedGroup(chatId: number): Promise<boolean> {
  const { data } = await supabase.from("authorized_groups").select("id").eq("group_id", chatId.toString()).maybeSingle();
  return !!data;
}

async function getSettings(chatId: number) {
  const { data } = await supabase.from("bot_settings").select("*").eq("chat_id", chatId).maybeSingle();
  if (data) return data;
  const { data: newData } = await supabase.from("bot_settings").insert({ chat_id: chatId }).select().single();
  return newData;
}

async function storeMessage(chatId: number, messageId: number) {
  await supabase.from("stored_messages").insert({ chat_id: chatId.toString(), message_id: messageId });
}

async function storeBotReply(chatId: number, chatType: string, reply: { ok: boolean; result?: { message_id: number } }) {
  if (chatType !== "private" && reply.ok && reply.result) {
    await storeMessage(chatId, reply.result.message_id);
  }
}

async function logAction(chatId: number, actionType: string, userId?: number, username?: string, details?: string) {
  await supabase.from("activity_logs").insert({ chat_id: chatId, action_type: actionType, user_id: userId, username, details });
}

// ─── Warning system helpers ───

async function getUserWarnings(chatId: number, userId: number) {
  const { data } = await supabase
    .from("warnings")
    .select("*")
    .eq("chat_id", chatId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  return data || [];
}

async function addWarning(chatId: number, userId: number, warnedBy: number, reason?: string) {
  await supabase.from("warnings").insert({ chat_id: chatId, user_id: userId, warned_by: warnedBy, reason });
}

async function resetWarnings(chatId: number, userId: number) {
  await supabase.from("warnings").delete().eq("chat_id", chatId).eq("user_id", userId);
}

// ─── Group permission helpers ───

async function lockGroup(chatId: number) {
  return tgCall("setChatPermissions", {
    chat_id: chatId,
    permissions: {
      can_send_messages: false,
      can_send_media_messages: false,
      can_send_polls: false,
      can_send_other_messages: false,
      can_add_web_page_previews: false,
      can_change_info: false,
      can_invite_users: false,
      can_pin_messages: false,
    },
  });
}

async function unlockGroup(chatId: number) {
  return tgCall("setChatPermissions", {
    chat_id: chatId,
    permissions: {
      can_send_messages: true,
      can_send_media_messages: true,
      can_send_polls: true,
      can_send_other_messages: true,
      can_add_web_page_previews: true,
      can_change_info: false,
      can_invite_users: true,
      can_pin_messages: false,
    },
  });
}

async function muteUser(chatId: number, userId: number, duration?: number) {
  const untilDate = duration ? Math.floor(Date.now() / 1000) + duration : 0;
  return tgCall("restrictChatMember", {
    chat_id: chatId,
    user_id: userId,
    permissions: {
      can_send_messages: false,
      can_send_media_messages: false,
      can_send_polls: false,
      can_send_other_messages: false,
      can_add_web_page_previews: false,
      can_change_info: false,
      can_invite_users: false,
      can_pin_messages: false,
    },
    ...(untilDate ? { until_date: untilDate } : {}),
  });
}

async function unmuteUser(chatId: number, userId: number) {
  return tgCall("restrictChatMember", {
    chat_id: chatId,
    user_id: userId,
    permissions: {
      can_send_messages: true,
      can_send_media_messages: true,
      can_send_polls: true,
      can_send_other_messages: true,
      can_add_web_page_previews: true,
      can_change_info: false,
      can_invite_users: true,
      can_pin_messages: false,
    },
  });
}

async function banUser(chatId: number, userId: number, duration?: number) {
  const untilDate = duration ? Math.floor(Date.now() / 1000) + duration : undefined;
  return tgCall("banChatMember", {
    chat_id: chatId,
    user_id: userId,
    ...(untilDate ? { until_date: untilDate } : {}),
  });
}

async function kickUser(chatId: number, userId: number) {
  // Ban then immediately unban = kick (removes user but they can rejoin)
  await tgCall("banChatMember", { chat_id: chatId, user_id: userId });
  await tgCall("unbanChatMember", { chat_id: chatId, user_id: userId, only_if_banned: true });
}

// ─── Get groups where user is admin ───

async function getAdminGroups(userId: number) {
  const { data: allGroups } = await supabase.from("bot_settings").select("chat_id, chat_title");
  if (!allGroups?.length) return [];
  const adminGroups = [];
  for (const group of allGroups) {
    if (await isGroupAdmin(group.chat_id, userId)) {
      adminGroups.push(group);
    }
  }
  return adminGroups;
}

// ─── Flood detection ───

function checkFlood(chatId: number, userId: number, limit: number, windowSec: number): boolean {
  const key = `${chatId}:${userId}`;
  const now = Date.now();
  const cutoff = now - windowSec * 1000;
  if (!floodTracker[key]) floodTracker[key] = [];
  floodTracker[key] = floodTracker[key].filter((t) => t > cutoff);
  floodTracker[key].push(now);
  return floodTracker[key].length > limit;
}

// ─── Private chat (DM) handlers ───

async function handlePrivateStart(chatId: number, userId: number) {
  if (await isBotAdmin(userId)) {
    const reply = await sendMessage(
      chatId,
      `🛡️ <b>IMMORTAL BOT — Admin Panel</b>\n\n` +
      `<b>Admin Commands:</b>\n` +
      `/add_group <code>&lt;groupId&gt;</code> — Authorize a group\n` +
      `/add_admin <code>&lt;userId&gt;</code> — Add a bot admin\n` +
      `/groups — Select a group to manage\n` +
      `/status — View group status\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━\n\n` +
      COMMAND_LIST
    );
    await storeBotReply(chatId, "private", reply);
    return;
  }

  const groups = await getAdminGroups(userId);

  if (groups.length === 0) {
    await sendMessage(
      chatId,
      "🛡️ <b>IMMORTAL BOT</b>\n\n" +
      "Welcome! To get started:\n" +
      "1️⃣ Add me to your group\n" +
      "2️⃣ Make me an admin (delete & ban perms)\n" +
      "3️⃣ Type /start again to manage\n\n" +
      "━━━━━━━━━━━━━━━━━━━━━\n\n" +
      COMMAND_LIST
    );
    return;
  }

  if (groups.length === 1) {
    userSelectedGroup[userId] = groups[0].chat_id;
    await sendMessage(
      chatId,
      `✅ <b>Connected to:</b> ${groups[0].chat_title || groups[0].chat_id}\n\n` +
      "<b>DM Commands:</b>\n" +
      "/ban_id <code>&lt;user_id&gt;</code> — Ban a user\n" +
      "/unban <code>&lt;user_id&gt;</code> — Unban a user\n" +
      "/groups — Switch group\n" +
      "/status — View group status\n\n" +
      "━━━━━━━━━━━━━━━━━━━━━\n\n" +
      COMMAND_LIST
    );
    return;
  }

  const keyboard = groups.map((g) => [
    { text: g.chat_title || `Group ${g.chat_id}`, callback_data: `select_group:${g.chat_id}` },
  ]);

  await sendMessage(
    chatId,
    "🛡️ <b>IMMORTAL BOT</b>\n\n" +
    "You're an admin in multiple groups.\nSelect a group to manage:",
    undefined,
    { inline_keyboard: keyboard }
  );
}

async function handlePrivateCommand(chatId: number, userId: number, username: string | undefined, text: string) {
  const parts = text.split(/\s+/);
  const cmd = parts[0].toLowerCase().split("@")[0];

  if (cmd === "/start" || cmd === "/groups" || cmd === "/help") {
    await handlePrivateStart(chatId, userId);
    return;
  }

  // Bot admin commands (DM only)
  if (cmd === "/add_admin") {
    if (!(await isBotAdmin(userId))) {
      await sendMessage(chatId, "⛔ You're not a bot admin.");
      return;
    }
    const targetId = parts[1] ? parseInt(parts[1]) : null;
    if (!targetId || isNaN(targetId)) {
      await sendMessage(chatId, "⚠️ Usage: /add_admin <code>&lt;userId&gt;</code>");
      return;
    }
    await supabase.from("bot_admins").upsert({ user_id: targetId, added_by: userId }, { onConflict: "user_id" });
    await sendMessage(chatId, `✅ Admin <b>${targetId}</b> added.`);
    return;
  }

  if (cmd === "/add_group") {
    if (!(await isBotAdmin(userId))) {
      await sendMessage(chatId, "⛔ You're not a bot admin.");
      return;
    }
    const groupId = parts[1];
    if (!groupId) {
      await sendMessage(chatId, "⚠️ Usage: /add_group <code>&lt;groupId&gt;</code>");
      return;
    }
    await supabase.from("authorized_groups").upsert(
      { group_id: groupId, added_by: username || userId.toString() },
      { onConflict: "group_id" }
    );
    await sendMessage(chatId, `✅ Group <b>${groupId}</b> authorized.`);
    return;
  }

  if (cmd === "/status") {
    const groupId = userSelectedGroup[userId];
    if (!groupId) {
      await sendMessage(chatId, "⚠️ No group selected. Use /start to select a group.");
      return;
    }
    const settings = await getSettings(groupId);
    await sendMessage(
      chatId,
      `📊 <b>Group Status: ${settings?.chat_title || groupId}</b>\n\n` +
      `🔗 Link Deletion: ${settings?.link_deletion_enabled ? "✅ ON" : "❌ OFF"}\n` +
      `🚫 Content Filter: ${settings?.content_filter_enabled ? "✅ ON" : "❌ OFF"}\n` +
      `🛡️ Anti-Spam: ${settings?.anti_spam_enabled ? "✅ ON" : "❌ OFF"}\n` +
      `⚠️ Warn Limit: ${settings?.warn_limit || 3} (action: ${settings?.warn_action || "ban"})\n` +
      `👋 Welcome: ${settings?.welcome_enabled ? "✅ ON" : "❌ OFF"}\n` +
      `📝 Blocked Keywords: ${settings?.blocked_keywords?.length || 0}`
    );
    return;
  }

  // Action commands requiring selected group
  const groupId = userSelectedGroup[userId];
  if (!groupId) {
    await sendMessage(chatId, "⚠️ No group selected. Use /start to select a group first.");
    return;
  }

  if (!(await isGroupAdmin(groupId, userId)) && !(await isBotAdmin(userId))) {
    await sendMessage(chatId, "⛔ You are no longer an admin in this group.");
    delete userSelectedGroup[userId];
    return;
  }

  switch (cmd) {
    case "/ban_id": {
      const targetId = parts[1] ? parseInt(parts[1]) : null;
      const duration = parts[2] ? parseDuration(parts[2]) : undefined;
      if (!targetId) { await sendMessage(chatId, "⚠️ Usage: /ban_id <code>&lt;user_id&gt;</code> [duration]"); return; }
      await banUser(groupId, targetId, duration || undefined);
      const durText = duration ? ` for ${parts[2]}` : "";
      await sendMessage(chatId, `🚫 User <b>${targetId}</b> has been banned${durText}.`);
      await logAction(groupId, "user_banned", targetId, undefined, `Banned by ID via DM by ${username || userId}${durText}`);
      break;
    }
    case "/unban": {
      const targetId = parts[1] ? parseInt(parts[1]) : null;
      if (!targetId) { await sendMessage(chatId, "⚠️ Usage: /unban <code>&lt;user_id&gt;</code>"); return; }
      await tgCall("unbanChatMember", { chat_id: groupId, user_id: targetId, only_if_banned: true });
      await sendMessage(chatId, `✅ User <b>${targetId}</b> has been unbanned.`);
      await logAction(groupId, "user_unbanned", targetId, undefined, `Unbanned via DM by ${username || userId}`);
      break;
    }
    default:
      await sendMessage(chatId, "❓ Unknown command. Use /start to see available commands.");
      break;
  }
}

// ─── Execute warn action (mute or ban) ───

async function executeWarnAction(chatId: number, userId: number, action: string, displayName: string, chatType: string) {
  if (action === "mute") {
    await muteUser(chatId, userId);
    const reply = await sendMessage(chatId, `🔇 <b>${displayName}</b> has been muted after reaching the warn limit.`);
    await storeBotReply(chatId, chatType, reply);
    await logAction(chatId, "user_muted", userId, undefined, "Auto-muted: warn limit reached");
  } else {
    await banUser(chatId, userId);
    const reply = await sendMessage(chatId, `🚫 <b>${displayName}</b> has been banned after reaching the warn limit.`);
    await storeBotReply(chatId, chatType, reply);
    await logAction(chatId, "user_banned", userId, undefined, "Auto-banned: warn limit reached");
  }
}

// ─── Group command handler ───

async function handleGroupCommand(
  chatId: number,
  messageId: number,
  fromUser: { id: number; username?: string; first_name?: string; last_name?: string },
  text: string,
  message: Record<string, unknown>
) {
  const parts = text.split(/\s+/);
  const cmd = parts[0].toLowerCase().split("@")[0];
  const chatType = (message.chat as Record<string, unknown>)?.type as string;

  // Detect anonymous admin (GroupAnonymousBot ID: 1087968824)
  const senderChat = message.sender_chat as Record<string, unknown> | undefined;
  const isAnonymousAdmin = fromUser.id === 1087968824 && senderChat && Number(senderChat.id) === chatId;

  // Store all command messages
  await storeMessage(chatId, messageId);

  // Admin check for most commands
  const adminRequired = [
    "/start", "/help", "/mute", "/unmute", "/ban", "/unban", "/ban_id", "/clean",
    "/warn", "/warnings", "/resetwarn", "/purge", "/kick", "/pin", "/unpin", "/unpinall",
    "/setwelcome", "/setgoodbye", "/setwarnlimit",
  ];

  if (adminRequired.includes(cmd)) {
    if (!isAnonymousAdmin) {
      const isGrpAdmin = await isGroupAdmin(chatId, fromUser.id);
      const isBotAdm = await isBotAdmin(fromUser.id);
      if (!isGrpAdmin && !isBotAdm) {
        const reply = await sendMessage(chatId, "⛔ Admins only.");
        await storeBotReply(chatId, chatType, reply);
        return;
      }
    }
  }

  switch (cmd) {
    case "/start":
    case "/help": {
      const reply = await sendMessage(chatId, COMMAND_LIST);
      await storeBotReply(chatId, chatType, reply);
      break;
    }

    // ─── WARN SYSTEM ───

    case "/warn": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      if (!reply_msg?.from) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a user's message to warn them.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const target = reply_msg.from as { id: number; username?: string; first_name?: string; last_name?: string };
      const targetName = getUserDisplayName(target);

      if (await isGroupAdmin(chatId, target.id)) {
        const reply = await sendMessage(chatId, "⚠️ Can't warn an admin.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }

      const reason = parts.slice(1).join(" ") || "No reason given";
      await addWarning(chatId, target.id, fromUser.id, reason);

      const warnings = await getUserWarnings(chatId, target.id);
      const settings = await getSettings(chatId);
      const warnLimit = settings?.warn_limit || 3;
      const warnAction = settings?.warn_action || "ban";

      if (warnings.length >= warnLimit) {
        const reply = await sendMessage(
          chatId,
          `⚠️ <b>${targetName}</b> warned (${warnings.length}/${warnLimit})\n` +
          `📝 <i>${reason}</i>\n\n` +
          `⛔ <b>Limit reached!</b> Action: ${warnAction}`,
          messageId
        );
        await storeBotReply(chatId, chatType, reply);
        await executeWarnAction(chatId, target.id, warnAction, targetName, chatType);
        await resetWarnings(chatId, target.id);
      } else {
        const reply = await sendMessage(
          chatId,
          `⚠️ <b>${targetName}</b> warned (${warnings.length}/${warnLimit})\n` +
          `📝 <i>${reason}</i>\n` +
          `${warnLimit - warnings.length} more → ${warnAction}`,
          messageId
        );
        await storeBotReply(chatId, chatType, reply);
      }
      await logAction(chatId, "user_warned", target.id, target.username, `Warned: ${reason} (${warnings.length}/${warnLimit})`);
      break;
    }

    case "/warnings": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      if (!reply_msg?.from) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a user to check their warnings.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const target = reply_msg.from as { id: number; username?: string; first_name?: string; last_name?: string };
      const targetName = getUserDisplayName(target);
      const warnings = await getUserWarnings(chatId, target.id);
      const settings = await getSettings(chatId);
      const warnLimit = settings?.warn_limit || 3;

      if (warnings.length === 0) {
        const reply = await sendMessage(chatId, `✅ <b>${targetName}</b> has no warnings.`, messageId);
        await storeBotReply(chatId, chatType, reply);
      } else {
        let msg = `⚠️ <b>${targetName}</b> — ${warnings.length}/${warnLimit} warnings:\n\n`;
        warnings.forEach((w, i) => {
          const date = new Date(w.created_at).toLocaleDateString();
          msg += `${i + 1}. ${w.reason || "No reason"} (${date})\n`;
        });
        const reply = await sendMessage(chatId, msg, messageId);
        await storeBotReply(chatId, chatType, reply);
      }
      break;
    }

    case "/resetwarn": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      if (!reply_msg?.from) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a user to reset their warnings.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const target = reply_msg.from as { id: number; username?: string; first_name?: string; last_name?: string };
      const targetName = getUserDisplayName(target);
      await resetWarnings(chatId, target.id);
      const reply = await sendMessage(chatId, `✅ Warnings reset for <b>${targetName}</b>.`, messageId);
      await storeBotReply(chatId, chatType, reply);
      await logAction(chatId, "warn_reset", target.id, target.username, `Reset by ${fromUser.username || fromUser.id}`);
      break;
    }

    // ─── GROUP CONTROL ───


    // ─── MODERATION COMMANDS ───

    case "/mute": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      if (!reply_msg?.from) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a user to mute.\nUsage: /mute [duration]", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const target = reply_msg.from as { id: number; username?: string; first_name?: string };
      if (await isGroupAdmin(chatId, target.id)) {
        const reply = await sendMessage(chatId, "⚠️ Can't mute an admin.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const duration = parts[1] ? parseDuration(parts[1]) : undefined;
      await muteUser(chatId, target.id, duration || undefined);
      const durText = duration ? ` for ${parts[1]}` : "";
      const reply = await sendMessage(chatId, `🔇 <b>${getUserDisplayName(target)}</b> has been muted${durText}.`);
      await storeBotReply(chatId, chatType, reply);
      await logAction(chatId, "user_muted", target.id, target.username, `Muted${durText}`);
      break;
    }

    case "/unmute": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      if (!reply_msg?.from) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a user to unmute.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const target = reply_msg.from as { id: number; username?: string; first_name?: string };
      await unmuteUser(chatId, target.id);
      const reply = await sendMessage(chatId, `🔊 <b>${getUserDisplayName(target)}</b> has been unmuted.`);
      await storeBotReply(chatId, chatType, reply);
      await logAction(chatId, "user_unmuted", target.id, target.username, `Unmuted`);
      break;
    }

    case "/ban": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      const targetIdArg = parts[1] ? parseInt(parts[1]) : null;

      if (reply_msg?.from) {
        const target = reply_msg.from as { id: number; username?: string; first_name?: string; last_name?: string };
        if (await isGroupAdmin(chatId, target.id)) {
          const reply = await sendMessage(chatId, "⚠️ Can't ban an admin.", messageId);
          await storeBotReply(chatId, chatType, reply);
          return;
        }
        const duration = parts[1] ? parseDuration(parts[1]) : undefined;
        await banUser(chatId, target.id, duration || undefined);
        const durText = duration ? ` for ${parts[1]}` : "";
        const reply = await sendMessage(chatId, `🚫 <b>${getUserDisplayName(target)}</b> has been banned${durText}.`, messageId);
        await storeBotReply(chatId, chatType, reply);
        await logAction(chatId, "user_banned", target.id, target.username, `Banned${durText}`);
      } else if (targetIdArg && !isNaN(targetIdArg)) {
        const duration = parts[2] ? parseDuration(parts[2]) : undefined;
        await banUser(chatId, targetIdArg, duration || undefined);
        const durText = duration ? ` for ${parts[2]}` : "";
        const reply = await sendMessage(chatId, `🚫 User <b>${targetIdArg}</b> has been banned${durText}.`, messageId);
        await storeBotReply(chatId, chatType, reply);
        await logAction(chatId, "user_banned", targetIdArg, undefined, `Banned by ID${durText}`);
      } else {
        const reply = await sendMessage(chatId, "⚠️ Reply to a user or provide ID.\nUsage: /ban [time] or /ban <code>&lt;id&gt;</code> [time]", messageId);
        await storeBotReply(chatId, chatType, reply);
      }
      break;
    }

    case "/unban": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      let targetId: number | null = null;
      let targetName = "";

      if (reply_msg?.from) {
        const target = reply_msg.from as { id: number; username?: string; first_name?: string; last_name?: string };
        targetId = target.id;
        targetName = getUserDisplayName(target);
      } else if (parts[1]) {
        targetId = parseInt(parts[1]);
        targetName = `User ${targetId}`;
      }

      if (!targetId || isNaN(targetId)) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a user or provide ID.\nUsage: /unban <code>&lt;id&gt;</code>", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      await tgCall("unbanChatMember", { chat_id: chatId, user_id: targetId, only_if_banned: true });
      const reply = await sendMessage(chatId, `✅ <b>${targetName}</b> has been unbanned.`, messageId);
      await storeBotReply(chatId, chatType, reply);
      await logAction(chatId, "user_unbanned", targetId, undefined, `Unbanned`);
      break;
    }

    case "/kick": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      if (!reply_msg?.from) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a user to kick them.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const target = reply_msg.from as { id: number; username?: string; first_name?: string; last_name?: string };
      if (await isGroupAdmin(chatId, target.id)) {
        const reply = await sendMessage(chatId, "⚠️ Can't kick an admin.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      await kickUser(chatId, target.id);
      const reply = await sendMessage(chatId, `👟 <b>${getUserDisplayName(target)}</b> has been kicked.`, messageId);
      await storeBotReply(chatId, chatType, reply);
      await logAction(chatId, "user_banned", target.id, target.username, "Kicked (can rejoin)");
      break;
    }

    case "/ban_id": {
      const targetId = parts[1] ? parseInt(parts[1]) : null;
      const duration = parts[2] ? parseDuration(parts[2]) : undefined;
      if (!targetId) {
        const reply = await sendMessage(chatId, "⚠️ Usage: /ban_id <code>&lt;id&gt;</code> [duration]", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      await banUser(chatId, targetId, duration || undefined);
      const durText = duration ? ` for ${parts[2]}` : "";
      const reply = await sendMessage(chatId, `🚫 User <b>${targetId}</b> has been banned${durText}.`);
      await storeBotReply(chatId, chatType, reply);
      await logAction(chatId, "user_banned", targetId, undefined, `Banned by ID${durText}`);
      break;
    }

    case "/clean": {
      const count = parts[1] ? Math.min(parseInt(parts[1]), 100) : 10;
      if (isNaN(count) || count < 1) {
        const reply = await sendMessage(chatId, "⚠️ Usage: /clean <code>&lt;number&gt;</code>");
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      for (let i = 0; i < count; i++) {
        await deleteMessage(chatId, messageId - i);
      }
      const notice = await sendMessage(chatId, `🧹 Cleaned ${count} messages.`);
      if (notice.ok) {
        setTimeout(async () => { await deleteMessage(chatId, notice.result.message_id); }, 3000);
      }
      await logAction(chatId, "messages_cleaned", fromUser.id, fromUser.username, `Cleaned ${count} messages`);
      break;
    }

    case "/purge": {
      if (!message.reply_to_message) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a message. All messages after it will be deleted.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const startMsgId = (message.reply_to_message as Record<string, unknown>).message_id as number;
      let deletedCount = 0;
      for (let i = startMsgId; i <= messageId; i++) {
        const result = await deleteMessage(chatId, i);
        if (result.ok) deletedCount++;
      }
      const notice = await sendMessage(chatId, `🧹 Purged ${deletedCount} messages.`);
      if (notice.ok) {
        setTimeout(async () => { await deleteMessage(chatId, notice.result.message_id); }, 3000);
      }
      await logAction(chatId, "messages_cleaned", fromUser.id, fromUser.username, `Purged ${deletedCount} messages`);
      break;
    }

    // ─── UTILITY COMMANDS ───


    case "/id": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      if (reply_msg?.from) {
        const target = reply_msg.from as { id: number; username?: string; first_name?: string };
        const reply = await sendMessage(chatId,
          `🆔 <b>User:</b> ${getUserDisplayName(target)}\n` +
          `<b>ID:</b> <code>${target.id}</code>\n` +
          `<b>Chat ID:</b> <code>${chatId}</code>`,
          messageId
        );
        await storeBotReply(chatId, chatType, reply);
      } else {
        const reply = await sendMessage(chatId,
          `🆔 <b>Your ID:</b> <code>${fromUser.id}</code>\n` +
          `<b>Chat ID:</b> <code>${chatId}</code>`,
          messageId
        );
        await storeBotReply(chatId, chatType, reply);
      }
      break;
    }

    case "/info": {
      const reply_msg = message.reply_to_message as Record<string, unknown> | undefined;
      const target = reply_msg?.from
        ? reply_msg.from as { id: number; username?: string; first_name?: string; last_name?: string }
        : fromUser;

      const memberRes = await tgCall("getChatMember", { chat_id: chatId, user_id: target.id });
      const status = memberRes.ok ? memberRes.result.status : "unknown";
      const warnings = await getUserWarnings(chatId, target.id);
      const settings = await getSettings(chatId);
      const warnLimit = settings?.warn_limit || 3;

      const statusEmoji: Record<string, string> = {
        creator: "👑 Creator",
        administrator: "⭐ Admin",
        member: "👤 Member",
        restricted: "🔇 Restricted",
        left: "🚪 Left",
        kicked: "🚫 Banned",
      };

      const reply = await sendMessage(chatId,
        `📋 <b>User Info</b>\n\n` +
        `👤 <b>Name:</b> ${target.first_name || ""}${target.last_name ? " " + target.last_name : ""}\n` +
        `🏷 <b>Username:</b> ${target.username ? "@" + target.username : "None"}\n` +
        `🆔 <b>ID:</b> <code>${target.id}</code>\n` +
        `📊 <b>Status:</b> ${statusEmoji[status] || status}\n` +
        `⚠️ <b>Warnings:</b> ${warnings.length}/${warnLimit}`,
        messageId
      );
      await storeBotReply(chatId, chatType, reply);
      break;
    }

    case "/pin": {
      if (!message.reply_to_message) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a message to pin it.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const targetMsgId = (message.reply_to_message as Record<string, unknown>).message_id as number;
      await pinMessage(chatId, targetMsgId);
      const reply = await sendMessage(chatId, "📌 Message pinned.", messageId);
      await storeBotReply(chatId, chatType, reply);
      break;
    }

    case "/unpin": {
      if (!message.reply_to_message) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a message to unpin it.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const targetMsgId = (message.reply_to_message as Record<string, unknown>).message_id as number;
      await unpinMessage(chatId, targetMsgId);
      const reply = await sendMessage(chatId, "📌 Message unpinned.", messageId);
      await storeBotReply(chatId, chatType, reply);
      break;
    }

    case "/unpinall": {
      await unpinAllMessages(chatId);
      const reply = await sendMessage(chatId, "📌 All messages unpinned.", messageId);
      await storeBotReply(chatId, chatType, reply);
      break;
    }

    case "/report": {
      if (!message.reply_to_message) {
        const reply = await sendMessage(chatId, "⚠️ Reply to a message to report the user.", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      const target = (message.reply_to_message as Record<string, unknown>).from as {
        id: number; username?: string; first_name?: string; last_name?: string;
      };
      const reporterName = getUserDisplayName(fromUser);
      const targetName = getUserDisplayName(target);

      // Notify admins
      const adminsRes = await tgCall("getChatAdministrators", { chat_id: chatId });
      if (adminsRes.ok) {
        const adminMentions = adminsRes.result
          .filter((a: Record<string, unknown>) => !(a.user as Record<string, unknown>).is_bot)
          .map((a: Record<string, unknown>) => {
            const u = a.user as { id: number; username?: string; first_name?: string };
            return u.username ? `@${u.username}` : `<a href="tg://user?id=${u.id}">${u.first_name || u.id}</a>`;
          })
          .join(" ");
        const reply = await sendMessage(chatId,
          `🚨 <b>Report</b>\n\n` +
          `${reporterName} reported ${targetName}\n\n` +
          `👮 ${adminMentions}`,
          messageId
        );
        await storeBotReply(chatId, chatType, reply);
      }
      break;
    }

    // ─── SETTINGS COMMANDS ───

    case "/setwelcome": {
      const welcomeMsg = parts.slice(1).join(" ");
      if (!welcomeMsg) {
        const reply = await sendMessage(chatId,
          "⚠️ Usage: /setwelcome <code>&lt;message&gt;</code>\n\n" +
          "Placeholders: {name}, {username}, {group}",
          messageId
        );
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      await supabase.from("bot_settings").update({
        welcome_message: welcomeMsg,
        welcome_enabled: true,
      }).eq("chat_id", chatId);
      const reply = await sendMessage(chatId, `✅ Welcome message set!\n\nPreview:\n${welcomeMsg}`, messageId);
      await storeBotReply(chatId, chatType, reply);
      break;
    }

    case "/setgoodbye": {
      const goodbyeMsg = parts.slice(1).join(" ");
      if (!goodbyeMsg) {
        const reply = await sendMessage(chatId,
          "⚠️ Usage: /setgoodbye <code>&lt;message&gt;</code>\n\n" +
          "Placeholders: {name}, {username}",
          messageId
        );
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      await supabase.from("bot_settings").update({
        goodbye_message: goodbyeMsg,
      }).eq("chat_id", chatId);
      const reply = await sendMessage(chatId, `✅ Goodbye message set!\n\nPreview:\n${goodbyeMsg}`, messageId);
      await storeBotReply(chatId, chatType, reply);
      break;
    }

    case "/setwarnlimit": {
      const limit = parts[1] ? parseInt(parts[1]) : null;
      if (!limit || isNaN(limit) || limit < 1 || limit > 20) {
        const reply = await sendMessage(chatId, "⚠️ Usage: /setwarnlimit <code>&lt;1-20&gt;</code>", messageId);
        await storeBotReply(chatId, chatType, reply);
        return;
      }
      await supabase.from("bot_settings").update({ warn_limit: limit }).eq("chat_id", chatId);
      const reply = await sendMessage(chatId, `✅ Warn limit set to <b>${limit}</b>.`, messageId);
      await storeBotReply(chatId, chatType, reply);
      break;
    }

    default:
      break;
  }
}

// ─── Auto-moderation ───

async function handleAutoModeration(
  chatId: number,
  messageId: number,
  fromUser: { id: number; username?: string; first_name?: string; last_name?: string },
  text: string,
  message: Record<string, unknown>
) {
  if (await isGroupAdmin(chatId, fromUser.id)) return;

  const settings = await getSettings(chatId);
  if (!settings) return;

  // 1. Forward blocking
  if (settings.forward_blocking && message.forward_from) {
    await deleteMessage(chatId, messageId);
    const reply = await sendMessage(chatId, `⚠️ <b>${getUserDisplayName(fromUser)}</b> — Forwarded messages not allowed.`);
    if (reply.ok) setTimeout(async () => { await deleteMessage(chatId, reply.result.message_id); }, 10000);
    await logAction(chatId, "content_filtered", fromUser.id, fromUser.username, "Forwarded message deleted");
    return;
  }

  // 2. Anti-spam / Flood control
  if (settings.anti_spam_enabled) {
    const isFlooding = checkFlood(chatId, fromUser.id, settings.flood_limit || 5, settings.flood_time_window || 5);
    if (isFlooding) {
      await muteUser(chatId, fromUser.id, 300);
      await deleteMessage(chatId, messageId);
      const reply = await sendMessage(chatId, `🚫 <b>${getUserDisplayName(fromUser)}</b> muted 5 min (flood).`);
      if (reply.ok) setTimeout(async () => { await deleteMessage(chatId, reply.result.message_id); }, 15000);
      await logAction(chatId, "user_muted", fromUser.id, fromUser.username, "Auto-muted: flood");
      return;
    }

    if (text && isMostlyCaps(text, settings.caps_lock_limit || 70)) {
      await deleteMessage(chatId, messageId);
      const reply = await sendMessage(chatId, `⚠️ <b>${getUserDisplayName(fromUser)}</b> — No excessive caps.`);
      if (reply.ok) setTimeout(async () => { await deleteMessage(chatId, reply.result.message_id); }, 10000);
      await logAction(chatId, "content_filtered", fromUser.id, fromUser.username, "Caps deleted");
      return;
    }
  }

  // 3. Bot keyword detection — any mention of "bot" in any form gets deleted + muted
  if (text) {
    const botPatterns = [
      /bot/i,                              // "bot" anywhere: userbametoolbot, mybot, botname
      /b[_\-\.\ ]+o[_\-\.\ ]+t/i,         // b_o_t, b-o-t, b.o.t, b o t
      /b0t/i,                              // b0t (leet) anywhere
      /@\w+/i,                             // any @mention with "bot" caught by first pattern
    ];
    const containsBotKeyword = botPatterns.some((p) => p.test(text));
    if (containsBotKeyword) {
      await deleteMessage(chatId, messageId);
      await muteUser(chatId, fromUser.id, 0); // permanent mute
      await addWarning(chatId, fromUser.id, 0, "Bot keyword detected");
      const reply = await sendMessage(chatId, `🤖🚫 <b>${getUserDisplayName(fromUser)}</b> — Bot-related content is not allowed! User has been muted.`);
      if (reply.ok) setTimeout(async () => { await deleteMessage(chatId, reply.result.message_id); }, 15000);
      await logAction(chatId, "user_muted", fromUser.id, fromUser.username, "Bot keyword — auto-muted");
      return;
    }
  }

  // 4. Link detection — only X/Twitter links allowed for normal users
  if (settings.link_deletion_enabled && text && containsLink(text)) {
    const isXTwitterLink = /x\.com\/|twitter\.com\//i.test(text);
    const isWhitelisted = isWhitelistedLink(text, settings.link_whitelist || []);

    if (!isXTwitterLink && !isWhitelisted) {
      await deleteMessage(chatId, messageId);
      await addWarning(chatId, fromUser.id, 0, "Non-X link shared");
      const warnings = await getUserWarnings(chatId, fromUser.id);
      const warnLimit = settings.warn_limit || 3;

      if (warnings.length >= warnLimit) {
        const warnAction = settings.warn_action || "ban";
        await sendMessage(chatId, `🚫 <b>${getUserDisplayName(fromUser)}</b> — Only X/Twitter links are allowed!\n\n⛔ Limit reached! Action: ${warnAction}`);
        await executeWarnAction(chatId, fromUser.id, warnAction, getUserDisplayName(fromUser), "group");
        await resetWarnings(chatId, fromUser.id);
      } else {
        await sendMessage(chatId, `🚫 <b>${getUserDisplayName(fromUser)}</b> — Only X/Twitter links are allowed! ⚠️ Warning ${warnings.length}/${warnLimit}`);
      }
      await logAction(chatId, "link_deleted", fromUser.id, fromUser.username, "Non-X link deleted");
      return;
    }
  }

  // 5. Content filter
  if (settings.content_filter_enabled && text && containsBadContent(text, settings.blocked_keywords || [])) {
    await deleteMessage(chatId, messageId);
    await addWarning(chatId, fromUser.id, 0, "Inappropriate content");
    const warnings = await getUserWarnings(chatId, fromUser.id);
    const warnLimit = settings.warn_limit || 3;

    if (warnings.length >= warnLimit) {
      const warnAction = settings.warn_action || "ban";
      await sendMessage(chatId, `${settings.content_warning_message}\n\n⛔ <b>${getUserDisplayName(fromUser)}</b> — Limit reached! Action: ${warnAction}`);
      await executeWarnAction(chatId, fromUser.id, warnAction, getUserDisplayName(fromUser), "group");
      await resetWarnings(chatId, fromUser.id);
    } else {
      await sendMessage(chatId, `${settings.content_warning_message}\n⚠️ <b>${getUserDisplayName(fromUser)}</b> — Warning ${warnings.length}/${warnLimit}`);
    }
    await logAction(chatId, "content_filtered", fromUser.id, fromUser.username, `Content filtered`);
    return;
  }
}

// ─── Welcome/Goodbye handler ───

async function handleMemberChanges(chatId: number, message: Record<string, unknown>) {
  const settings = await getSettings(chatId);

  // Track new members in group_members table regardless of welcome setting
  const newMembers = message.new_chat_members as Array<{ id: number; username?: string; first_name?: string; last_name?: string; is_bot?: boolean }> | undefined;
  if (newMembers?.length) {
    for (const member of newMembers) {
      if (member.is_bot) continue;
      await supabase.from("group_members").upsert(
        { chat_id: chatId, user_id: member.id, first_name: member.first_name || null, username: member.username || null, last_seen: new Date().toISOString() },
        { onConflict: "chat_id,user_id" }
      );
    }
  }

  // Remove left members
  const leftMember = message.left_chat_member as { id: number; is_bot?: boolean } | undefined;
  if (leftMember && !leftMember.is_bot) {
    await supabase.from("group_members").delete().eq("chat_id", chatId).eq("user_id", leftMember.id);
  }

  if (!settings?.welcome_enabled) return;

  if (newMembers?.length) {
    for (const member of newMembers) {
      if (member.is_bot) continue;
      const name = getUserDisplayName(member);
      let welcomeText = settings.welcome_message || `👋 Welcome <b>${name}</b> to the group!`;
      welcomeText = welcomeText
        .replace(/\{name\}/gi, name)
        .replace(/\{username\}/gi, member.username ? `@${member.username}` : name)
        .replace(/\{group\}/gi, (message.chat as Record<string, unknown>)?.title as string || "the group");
      const reply = await sendMessage(chatId, welcomeText);
      await storeBotReply(chatId, "group", reply);
    }
  }

  if (leftMember && !leftMember.is_bot) {
    const name = getUserDisplayName(leftMember as { id: number; username?: string; first_name?: string; last_name?: string });
    if (settings.goodbye_message) {
      let goodbyeText = settings.goodbye_message
        .replace(/\{name\}/gi, name)
        .replace(/\{username\}/gi, (leftMember as Record<string, unknown>).username ? `@${(leftMember as Record<string, unknown>).username}` : name);
      const reply = await sendMessage(chatId, goodbyeText);
      await storeBotReply(chatId, "group", reply);
    }
  }
}

// ─── Callback query handler ───

async function handleCallbackQuery(callbackQuery: Record<string, unknown>) {
  const data = callbackQuery.data as string;
  const from = callbackQuery.from as { id: number; username?: string; first_name?: string };
  const message = callbackQuery.message as { chat: { id: number }; message_id: number };

  if (data.startsWith("select_group:")) {
    const groupId = parseInt(data.split(":")[1]);
    if (!(await isGroupAdmin(groupId, from.id)) && !(await isBotAdmin(from.id))) {
      await answerCallbackQuery(callbackQuery.id as string, "⛔ Not an admin of this group.");
      return;
    }
    userSelectedGroup[from.id] = groupId;
    const settings = await getSettings(groupId);
    const title = settings?.chat_title || `Group ${groupId}`;

    await editMessageText(
      message.chat.id,
      message.message_id,
      `✅ <b>Selected:</b> ${title}\n\n` +
      "<b>DM Commands:</b>\n" +
      "/ban_id <code>&lt;user_id&gt;</code> [duration] — Ban a user\n" +
      "/unban <code>&lt;user_id&gt;</code> — Unban a user\n" +
      "/groups — Switch group\n" +
      "/status — View group status"
    );
    await answerCallbackQuery(callbackQuery.id as string, `Selected: ${title}`);
  }
}

// ─── Main handler ───

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const update = await req.json();
    console.log("[Webhook] Update received:", JSON.stringify(update).slice(0, 500));

    if (update.callback_query) {
      await handleCallbackQuery(update.callback_query);
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });
    }

    const message = update.message;
    if (!message) {
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });
    }

    const chatId = message.chat.id;
    const chatType = message.chat.type;
    const messageId = message.message_id;
    const fromUser = message.from;
    const text = message.text || message.caption || "";

    if (chatType === "private") {
      if (text.startsWith("/")) {
        await handlePrivateCommand(chatId, fromUser.id, fromUser.username, text);
      } else {
        await sendMessage(chatId, "💡 Use /start to see commands and select a group.");
      }
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });
    }

    // Group/supergroup — track member + update chat title
    if (fromUser && !fromUser.is_bot) {
      await supabase.from("group_members").upsert(
        { chat_id: chatId, user_id: fromUser.id, first_name: fromUser.first_name || null, username: fromUser.username || null, last_seen: new Date().toISOString() },
        { onConflict: "chat_id,user_id" }
      );
    }

    if (message.chat.title) {
      await supabase
        .from("bot_settings")
        .upsert({ chat_id: chatId, chat_title: message.chat.title }, { onConflict: "chat_id" });
    }

    if (message.new_chat_members || message.left_chat_member) {
      await handleMemberChanges(chatId, message);
    }

    // #all and #admin mention triggers (admin only, works anywhere in message text)
    if (text) {
      const isAdmin = await isGroupAdmin(chatId, fromUser.id) || await isBotAdmin(fromUser.id);
      const isAnonymousAdmin = fromUser.id === 1087968824 && message.sender_chat && Number(message.sender_chat.id) === chatId;

      if (isAdmin || isAnonymousAdmin) {
        if (/#all\b/i.test(text)) {
          // Strip #all from the original message to get the user's actual text
          const originalText = text.replace(/#all\b/gi, "").trim();
          // Fetch all tracked members for this group
          const { data: members } = await supabase.from("group_members").select("user_id, first_name, username").eq("chat_id", chatId);
          if (members && members.length > 0) {
            const mentions = members
              .filter((m: Record<string, unknown>) => m.user_id !== fromUser.id)
              .map((m: Record<string, unknown>) => {
                if (m.username) return `@${m.username}`;
                return `<a href="tg://user?id=${m.user_id}">${m.first_name || m.user_id}</a>`;
              });
            // Build header: show original message text if present
            const header = originalText
              ? `📢 ${originalText}\n\n`
              : `📢 <b>Attention everyone!</b>\n\n`;
            for (let i = 0; i < mentions.length; i += 50) {
              const chunk = mentions.slice(i, i + 50).join(" ");
              const msg = i === 0 ? `${header}${chunk}` : chunk;
              const reply = await sendMessage(chatId, msg);
              await storeBotReply(chatId, chatType, reply);
            }
          } else {
            const msg = originalText
              ? `📢 ${originalText}\n\n@all — All members please check this chat.`
              : `📢 <b>Attention everyone!</b>\n@all — All members please check this chat.`;
            const reply = await sendMessage(chatId, msg);
            await storeBotReply(chatId, chatType, reply);
          }
          await logAction(chatId, "mention_all", fromUser.id, fromUser.username, `Tagged all (${members?.length || 0} members)`);
        }
        if (/#admin\b/i.test(text)) {
          const adminsRes = await tgCall("getChatAdministrators", { chat_id: chatId });
          if (adminsRes.ok) {
            const adminMentions = adminsRes.result
              .filter((a: Record<string, unknown>) => !(a.user as Record<string, unknown>).is_bot)
              .map((a: Record<string, unknown>) => {
                const u = a.user as { id: number; username?: string; first_name?: string };
                return u.username ? `@${u.username}` : `<a href="tg://user?id=${u.id}">${u.first_name || u.id}</a>`;
              })
              .join(" ");
            const reply = await sendMessage(chatId, `👮 <b>Admins:</b> ${adminMentions}`);
            await storeBotReply(chatId, chatType, reply);
            await logAction(chatId, "mention_admins", fromUser.id, fromUser.username, "Tagged all admins");
          }
        }
      }
    }

    if (text.startsWith("/")) {
      await handleGroupCommand(chatId, messageId, fromUser, text, message);
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });
    }

    await handleAutoModeration(chatId, messageId, fromUser, text, message);

    return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });
  } catch (error) {
    console.error("[Webhook] Error:", error);
    return new Response(JSON.stringify({ error: String(error) }), { status: 500, headers: corsHeaders });
  }
});
