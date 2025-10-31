# ZENAI Twitch IRC Bot Deployment

External IRC component for ZENAI that handles Twitch chat and communicates with Supabase Edge Functions.

## 🚀 Quick Start

### 1. Prerequisites

- Node.js 16+ installed (uses node-fetch polyfill for compatibility)
- Twitch account for your bot
- Supabase project with deployed `unified-chatbot` Edge Function

### 2. Setup

```bash
# Clone or download this folder
cd twitch-irc-deployment

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your values
nano .env
```

### 3. Configure Environment Variables

Edit `.env` with your actual values:

```bash
# Get Twitch OAuth token from: https://twitchapps.com/tmi/
TWITCH_BOT_USERNAME=your_bot_username
TWITCH_OAUTH_TOKEN=oauth:your_oauth_token
TWITCH_CHANNEL=#your_channel

# Your Supabase Edge Function URL
SUPABASE_FUNCTION_URL=https://your-project-ref.supabase.co/functions/v1/unified-chatbot
SUPABASE_SERVICE_ROLE=your_supabase_service_role_key
```

### 4. Start the Bot

```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

## 📋 Deployment Options

### Replit (Recommended for simplicity)

1. **Create new Replit**
   - Go to [replit.com](https://replit.com)
   - Create "Node.js" repl
   - Name it `zenai-twitch-bot`

2. **Upload Files**
   - Upload all files from `twitch-irc-deployment/` folder

3. **Install Dependencies**
   ```bash
   npm install
   ```

4. **Configure Secrets**
   - Go to "Secrets" (lock icon) in Replit
   - Add all environment variables from `.env.example`

5. **Run the Bot**
   ```bash
   npm start
   ```

### Other Platforms

For Railway, Heroku, or other platforms:
1. Upload the files to your hosting platform
2. Set the environment variables listed in `.env.example`
3. Run `npm install && npm start`

## 🔧 Configuration

### Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `TWITCH_BOT_USERNAME` | Bot account username | `zenai_bot` |
| `TWITCH_OAUTH_TOKEN` | OAuth token from Twitch | `oauth:abc123...` |
| `TWITCH_CHANNEL` | Channel to join | `#zenai_channel` |
| `SUPABASE_FUNCTION_URL` | Edge Function URL | `https://.../functions/v1/unified-chatbot` |
| `SUPABASE_SERVICE_ROLE` | Service role key (preferred) | `eyJ...` |
| `SUPABASE_ANON_KEY` | Anonymous key (fallback) | `eyJ...` |

## 📊 Monitoring

### Logs

The bot outputs logs to console. Monitor these for:
- Connection status to Twitch IRC
- Message processing events
- API calls to Edge Functions
- Error messages and warnings

### Common Issues

#### ❌ "Login authentication failed"
- Check `TWITCH_OAUTH_TOKEN` format (must start with `oauth:`)
- Verify token is not expired
- Ensure bot account exists

#### ❌ "Edge Function timeout"
- Check `SUPABASE_FUNCTION_URL` is correct
- Verify Unified Chatbot function is deployed
- Check network connectivity

#### ❌ "No response in chat"
- Verify bot has moderator privileges in channel
- Check if `@mention` is required
- Review Edge Function logs

## 🔄 Message Flow (Updated)

```
1. User: "@zenai_bot hello"
2. IRC Bot receives message via tmi.js
3. Bot extracts mention and creates StandardizedMessage:
   {
     "messageId": "twitch-123456789",
     "userId": "1379180052",
     "userInfo": { "username": "user", "displayName": "User" },
     "conversationId": "#channel",
     "conversationInfo": { "isGroup": true, "channelId": "#channel" },
     "content": { "text": "hello", "type": "text" },
     "timestamp": 1761745874870,
     "rawPayload": { ... }
   }
4. Bot sends HTTP POST to Unified Chatbot Edge Function
5. Unified Message Processor handles AI response, conversation management, and database operations
6. Unified Chatbot returns: {"success": true, "response": "Hello! ..."}
7. IRC Bot sends: "@user Hello! ..."
```

## 🛠️ Development

### Project Structure

```
twitch-irc-deployment/
├── index.ts          # Main bot application
├── package.json      # Dependencies and scripts
├── tsconfig.json     # TypeScript configuration
├── .env.example      # Environment template
└── README.md         # This file
```

### Adding Features

- **Modify `index.ts`** for new IRC event handlers
- **Add to `package.json`** for new dependencies

### Code Style

- Use TypeScript for type safety
- Use async/await for asynchronous operations
- Include comprehensive error handling
- Add logging for debugging
- Follow ES6+ syntax

## 🚀 Production Deployment Checklist

- [ ] Environment variables configured
- [ ] Dependencies installed (`npm install`)
- [ ] Bot has channel moderator permissions
- [ ] Edge Function deployed and accessible
- [ ] Monitoring/logging enabled
- [ ] Auto-restart configured (PM2, Railway, Heroku, etc.)
- [ ] Backup deployment ready

## 📞 Support

### Common Commands

```bash
# Start bot
npm start

# Development mode
npm run dev

# Build TypeScript
npm run build
```

### Troubleshooting

1. **Check environment variables**: `npx ts-node -e "console.log(process.env)"`
2. **Verify Edge Function**: Use curl to test the endpoint
3. **Check permissions**: Ensure bot is moderator in channel
4. **Check TypeScript compilation**: `npm run build`

### Getting Help

- Check the [ZENAI main repository](https://github.com/ZennithAI/ZENAI)
- Review Supabase Unified Chatbot logs
- Test with minimal configuration

---

**Happy chatting! 🎉**

The ZENAI Twitch IRC Bot is now ready to bring AI-powered conversations to your Twitch community.

## 🔗 Integration Notes

This Twitch IRC deployment integrates with the **Unified Message Processor** system, which provides:

- **Cross-platform conversation management** - Consistent behavior across WhatsApp, Telegram, Slack, Discord, and Twitch
- **Centralized database operations** - All conversations and messages stored in Supabase
- **Advanced AI features** - Conversation history, slash commands, and multi-model support
- **Rate limiting and metrics** - Built-in protection and monitoring
- **Unified logging and debugging** - Consistent logging across all platforms