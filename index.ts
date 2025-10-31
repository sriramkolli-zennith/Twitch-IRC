/**
 * 🧠 ZENAI Twitch IRC Bot - Optimized
 * External IRC bridge connecting Twitch chat to Supabase Unified Chatbot
 * Maintains full compatibility with unified chatbot API while improving performance & safety
 */

// Use native fetch (Node 18+)
import tmi from 'tmi.js';
import dotenv from 'dotenv';
dotenv.config();

// 🧩 --- Environment Validation ---
function validateEnv(vars: string[]): void {
  const missing = vars.filter(v => !process.env[v]);
  if (missing.length > 0) {
    console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}

validateEnv([
  'TWITCH_BOT_USERNAME',
  'TWITCH_OAUTH_TOKEN',
  'TWITCH_CHANNEL',
  'SUPABASE_FUNCTION_URL'
]);

// 🧩 --- Helper Logger ---
const log = {
  info: (...msg: any[]) => console.log('ℹ️', ...msg),
  warn: (...msg: any[]) => console.warn('⚠️', ...msg),
  error: (...msg: any[]) => console.error('❌', ...msg),
  success: (...msg: any[]) => console.log('✅', ...msg),
};

// Standardized message format for unified chatbot system
interface StandardizedMessage {
  // Message identification
  messageId: string;
  userId: string;

  // User information
  userInfo: {
    username?: string;
    displayName?: string;
    email?: string;
    languageCode?: string;
    isBot?: boolean;
    roles?: string[];
  };

  // Conversation context
  conversationId: string;
  conversationInfo: {
    isGroup: boolean;
    isDM: boolean;
    channelId?: string;
    channelName?: string;
    threadId?: string;
    participants?: string[];
  };

  // Message content
  content: {
    text?: string;
    type: 'text' | 'photo' | 'video' | 'audio' | 'document' | 'location' | 'reaction' | 'other';
    mediaUrl?: string;
    caption?: string;
    mentions?: string[];
  };

  // Metadata
  timestamp: number;
  platform: 'twitch';
  rawPayload: any;
}

// Unified chatbot API response format
interface UnifiedChatbotResponse {
  success?: boolean;
  response?: string;
  message?: string;
  error?: string;
  reply?: string;
  metadata?: {
    conversationId?: string;
    responseTime?: number;
    model?: string;
    tokens?: number;
  };
}

// Bot configuration (simplified)
interface BotConfig {
  identity: {
    username: string;
    password: string;
  };
  channels: string[];
  platform: 'twitch';
}

// 🧩 --- Optimized Rate Limiter ---
class RateLimiter {
  private map = new Map<string, { count: number; reset: number }>();
  private readonly limit = 5;
  private readonly windowMs = 60000;
  private cleanupThreshold = 50; // Cleanup every 50 messages instead of time-based

  canSend(user: string): boolean {
    const now = Date.now();
    const entry = this.map.get(user);

    if (!entry || now > entry.reset) {
      this.map.set(user, { count: 1, reset: now + this.windowMs });
      return true;
    }
    if (entry.count >= this.limit) return false;
    entry.count++;
    return true;
  }

  cleanup(): void {
    // Only cleanup when map gets large to avoid frequent iterations
    if (this.map.size > this.cleanupThreshold) {
      const now = Date.now();
      for (const [u, e] of this.map) {
        if (now > e.reset) this.map.delete(u);
      }
      this.cleanupThreshold = Math.max(10, this.map.size + 10); // Adaptive threshold
    }
  }
}// 🧩 --- Optimized Main Bot Class ---
class ZENAITwitchBot {
  private client: tmi.Client | null = null;
  private limiter = new RateLimiter();
  private isConnected = false;
  private readonly url = process.env.SUPABASE_FUNCTION_URL!;

  constructor() {
    this.setupClient();
  }

  private setupClient(): void {
    const { TWITCH_BOT_USERNAME, TWITCH_OAUTH_TOKEN, TWITCH_CHANNEL } = process.env;

    this.client = new tmi.Client({
      identity: {
        username: TWITCH_BOT_USERNAME!,
        password: TWITCH_OAUTH_TOKEN!
      },
      channels: [TWITCH_CHANNEL!],
      options: {
        debug: false,
        messagesLogLevel: 'info'
      },
      connection: {
        reconnect: true,
        maxReconnectAttempts: 5,
        maxReconnectInterval: 30000
      }
    });

    // Optimized event handlers
    this.client.on('connected', (addr, port) => {
      this.isConnected = true;
      log.success(`Connected to Twitch IRC at ${addr}:${port}`);
      log.info(`Listening in channel: ${TWITCH_CHANNEL}`);
    });

    this.client.on('disconnected', reason => {
      this.isConnected = false;
      log.warn(`Disconnected from Twitch IRC: ${reason}`);
    });

    this.client.on('reconnect', () => log.info('🔄 Reconnecting to Twitch IRC...'));
    this.client.on('connecting', () => log.info('🔌 Connecting to Twitch IRC...'));
    this.client.on('logon', () => log.info('🔑 Logged in to Twitch IRC'));

    this.client.on('message', (ch, tags, msg, self) => {
      if (!self) this.onMessage(ch, tags, msg);
    });
  }

  // Optimized message handling with unified chatbot compatibility
  private async onMessage(channel: string, tags: tmi.ChatUserstate, message: string): Promise<void> {
    // Ignore empty messages
    if (!message.trim()) return;

    this.limiter.cleanup();

    try {
      // Check for bot mentions/commands (case-insensitive)
      const botUsername = process.env.TWITCH_BOT_USERNAME!.toLowerCase();
      const hasMention = message.toLowerCase().includes(`@${botUsername}`);
      const hasCommand = message.toLowerCase().startsWith('!zenai');

      if (!hasMention && !hasCommand) return;

      // Clean message content
      let cleanMessage = message
        .replace(new RegExp(`@${botUsername}`, 'i'), '')
        .replace(/^!zenai\s*/i, '')
        .trim();

      if (!cleanMessage) return;

      // Rate limiting
      const userId = tags['user-id'] || tags.username || 'unknown-user';
      if (!this.limiter.canSend(userId)) {
        log.warn(`🚫 Rate limited user ${userId}`);
        return;
      }

      const username = tags.username || tags['display-name'] || 'user';
      log.info(`💬 Message from ${username} in ${channel}: "${message}"`);
      log.info(`📝 Clean message: "${cleanMessage}"`);

      // Prepare standardized message (maintains unified chatbot compatibility)
      const standardizedMessage: StandardizedMessage = {
        messageId: tags.id || `twitch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        userId: userId,
        userInfo: {
          ...(tags.username && { username: tags.username }),
          ...(tags['display-name'] && { displayName: tags['display-name'] }),
          isBot: !!(tags.mod || tags.subscriber || tags.badges?.broadcaster),
          roles: this.getUserRoles(tags)
        },
        conversationId: channel,
        conversationInfo: {
          isGroup: true,
          isDM: false,
          channelId: channel,
          channelName: channel.slice(1),
          participants: []
        },
        content: {
          text: cleanMessage,
          type: 'text',
          mentions: this.extractMentions(message)
        },
        timestamp: tags['tmi-sent-ts'] ? parseInt(tags['tmi-sent-ts']) : Date.now(),
        platform: 'twitch',
        rawPayload: { tags, message, channel, self: false }
      };

      // Send to unified chatbot
      const response = await this.sendToUnifiedChatbot(standardizedMessage);

      // Send AI response back to Twitch
      if (response?.reply) {
        const formattedReply = this.formatReplyForTwitch(response.reply, username);
        await this.client!.say(channel, formattedReply);
        log.success(`✅ Replied to ${username}: ${formattedReply}`);
      } else {
        log.warn('⚠️ No reply received from unified chatbot');
      }

    } catch (error) {
      log.error('❌ Error processing message:', error);
      // Safe error response
      try {
        const username = tags.username || tags['display-name'] || 'user';
        await this.client!.say(channel, `@${username} Sorry, I encountered an error processing your request. Please try again.`);
      } catch (replyError) {
        log.error('❌ Error sending error response:', replyError);
      }
    }
  }

  // Extract user roles from Twitch badges
  private getUserRoles(tags: tmi.ChatUserstate): string[] {
    const roles: string[] = [];

    if (tags.badges) {
      if (tags.badges.broadcaster) roles.push('broadcaster');
      if (tags.badges.moderator) roles.push('moderator');
      if (tags.badges.subscriber) roles.push('subscriber');
      if (tags.badges.vip) roles.push('vip');
    }

    if (tags.mod) roles.push('mod');
    return roles;
  }

  // Extract mentions from message
  private extractMentions(message: string): string[] {
    const mentionRegex = /@(\w+)/g;
    const mentions: string[] = [];
    let match;

    while ((match = mentionRegex.exec(message)) !== null) {
      if (match[1]) {
        mentions.push(match[1]);
      }
    }

    return mentions;
  }

  // Format reply for Twitch character limits and formatting
  private formatReplyForTwitch(reply: string, username: string): string {
    // Twitch has a 500 character limit for messages
    const maxLength = 500;
    let formattedReply = `@${username} ${reply}`;

    if (formattedReply.length > maxLength) {
      // Truncate and add ellipsis
      formattedReply = formattedReply.substring(0, maxLength - 3) + '...';
    }

    return formattedReply;
  }

  // Optimized unified chatbot communication with loop-based retry
  private async sendToUnifiedChatbot(message: StandardizedMessage): Promise<{ reply?: string }> {
    const maxRetries = 3;
    const retryDelay = 1000;

    // Prepare payload in the format expected by unified chatbot for Twitch
    const payload = {
      platform: 'twitch',
      userId: message.userId,
      message: message.content.text || '',
      channelMetadata: {
        channel: message.conversationId,
        username: message.userInfo.username,
        displayName: message.userInfo.displayName,
        badges: message.rawPayload?.tags?.badges,
        subscriber: message.rawPayload?.tags?.subscriber,
        mod: message.rawPayload?.tags?.mod
      }
    };

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const startTime = Date.now();

        log.info(`📤 Sending to Unified Chatbot (attempt ${attempt}/${maxRetries})`);
        log.info(`   User: ${message.userInfo.displayName} (${message.userInfo.username})`);
        log.info(`   Content: "${message.content.text}"`);

        const response = await fetch(`${this.url}?platform=twitch`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_ANON_KEY || ''}`,
            'User-Agent': 'ZENAI-Twitch-Bot/1.0',
            'X-Platform': 'twitch'
          },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json() as UnifiedChatbotResponse;
        const responseTime = Date.now() - startTime;

        log.info(`📥 Unified Chatbot response (${responseTime}ms):`, JSON.stringify(data, null, 2));

        // Handle different response formats from unified chatbot
        if (data.reply) {
          return { reply: data.reply };
        } else if (data.success) {
          if (data.response) return { reply: data.response };
          if (data.message && data.message !== 'Webhook received') return { reply: data.message };
          log.warn('⚠️ Unified chatbot returned success but no response content');
          return { reply: 'I received your message but couldn\'t generate a response. Please try again.' };
        } else {
          const errorMessage = data.error || 'Unknown error from unified chatbot';
          log.error(`❌ Unified chatbot error: ${errorMessage}`);
          return { reply: `Sorry, I encountered an error: ${errorMessage}` };
        }

      } catch (error: any) {
        log.error(`❌ Unified Chatbot error (attempt ${attempt}):`, error.message);

        if (attempt < maxRetries) {
          log.info(`🔄 Retrying in ${retryDelay}ms...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
      }
    }

    return { reply: 'Sorry, I encountered an error processing your request. Please try again later.' };
  }

  // Start the bot
  async start(): Promise<void> {
    log.info('🤖 Initializing ZENAI Twitch IRC Bot...');
    if (!this.client) throw new Error('TMI client not initialized');

    await this.client.connect();

    log.success('🎉 ZENAI Twitch Bot started successfully!');
    log.info('🤖 Ready to respond to @zenai_bot mentions and !zenai commands');
  }
  // Optimized stop method
  async stop(): Promise<void> {
    if (this.client) {
      log.info('🛑 Stopping ZENAI Twitch Bot...');
      await this.client.disconnect();
      this.isConnected = false;
      log.success('✅ Bot stopped');
    }
  }
}

// Optimized startup with graceful error handling
const bot = new ZENAITwitchBot();

// Graceful shutdown handlers
process.on('SIGINT', async () => {
  log.info('\n🛑 Received SIGINT, shutting down gracefully...');
  await bot.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  log.info('\n🛑 Received SIGTERM, shutting down gracefully...');
  await bot.stop();
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  log.error('❌ Uncaught Exception:', error);
  bot.stop().finally(() => process.exit(1));
});

process.on('unhandledRejection', (reason, promise) => {
  log.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  bot.stop().finally(() => process.exit(1));
});

// Start the bot
bot.start().catch(error => {
  log.error('❌ Fatal error starting bot:', error);
  process.exit(1);
});

export default ZENAITwitchBot;