
# Telegram Group Management Bot with Web Dashboard

## Overview
A Telegram bot for group moderation with a web dashboard to monitor and configure settings. The bot will auto-delete links, filter inappropriate content, and provide admin commands for managing group members.

## Pages & Features

### 1. Dashboard (Home Page)
- Overview stats: messages deleted today, users banned, active groups
- Recent activity log showing bot actions (deleted messages, bans, mutes)
- Bot online/offline status indicator

### 2. Bot Moderation Features (running via Supabase Edge Function + Telegram Webhook)

**Auto-Moderation (automatic, no commands needed):**
- **Link Detection & Deletion**: Automatically detect and delete any Telegram links shared in the group, then show a notification message in the group (e.g., "⚠️ Links are not allowed in this group!")
- **Inappropriate Content Filter**: Automatically detect and delete messages containing inappropriate/adult keywords, with a warning notification

**Admin Commands (only group admins can use):**
- `/mute @user` — Mute a user (restrict from sending messages)
- `/unmute @user` — Unmute a user
- `/ban @user` — Ban a user from the group
- `/unban <user_id>` — Unban a user by their Telegram ID
- `/clean <number>` — Delete the last X messages from the chat
- `/ban_id <user_id>` — Ban a user by their Telegram user ID directly

**Mention/Tagging Commands (admin only):**
- `/all` — Tag/mention all members in the group
- `/admins` — Tag/mention all admin users in the group

### 3. Settings Page (Web Dashboard)
- Toggle auto-moderation features on/off (link deletion, content filter)
- Customize blocked keywords list
- Customize notification messages shown when content is deleted
- View list of banned/muted users

### 4. Activity Log Page
- Searchable log of all bot actions with timestamps
- Filter by action type (ban, mute, delete, etc.)

## Technical Approach
- **Backend**: Supabase Edge Function to handle Telegram webhook events and process bot commands
- **Database**: Supabase tables for activity logs, settings, banned/muted users, and group configuration
- **Bot Token**: Stored securely as a Supabase secret
- **Frontend**: React web dashboard for monitoring and configuration
