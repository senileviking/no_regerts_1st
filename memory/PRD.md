# Future Regerts - Product Requirements Document

## Original Problem Statement
Build a humorous AI web app called "Future Regerts" (spelling intentional) that predicts how much someone will regret a decision. User types a decision, clicks "Consult Future Me", and gets a humorous message from "Future You" with a Regret Score (0-100) and severity category.

## User Personas
- **Social Media Users**: Young adults seeking entertainment and shareable content
- **Decision Hesitators**: People wanting humorous validation/warning about choices
- **Content Creators**: Looking for fun interactive content to share

## Core Requirements (Static)
- Text input for decisions (max 500 chars)
- "Consult Future Me" submit button
- AI-generated humorous regret message using OpenAI GPT-5.2
- Regret Score meter (0-100)
- Severity categories: Safe Choice (0-20), Mild Mistake (21-40), Questionable (41-60), Bad Idea (61-80), Catastrophic Life Decision (81-100)
- Random example decisions button
- Share functionality (copy to clipboard + Twitter/X)
- Theme toggle (dark/light mode)

## What's Been Implemented (March 9, 2026)
- ✅ FastAPI backend with OpenAI GPT-5.2 integration via Emergent LLM key
- ✅ React frontend with Neo-Brutalist design
- ✅ Dark mode default with light mode toggle
- ✅ Regret prediction API endpoint
- ✅ Random example decisions ("Random Bad Idea" button)
- ✅ **Enhanced animated regret meter** with score count-up animation and scale markers
- ✅ Shake animation for high regret scores
- ✅ **Sound effects** for dramatic reveals (different tones based on score severity)
- ✅ Sound toggle button (mute/unmute)
- ✅ Copy to clipboard functionality (with improved fallback)
- ✅ Web Share API integration (with Twitter fallback)
- ✅ Shareable results page with unique links (/r/:regretId)
- ✅ "Challenge a Friend" button (pink accent)
- ✅ Public "Recent Regerts Feed" with "NO REGERTS???" header
- ✅ **Visually appealing result card** with decorative corner accent
- ✅ **"Think this prediction is wrong? Try a worse decision."** prompt text
- ✅ **Open Graph meta tags** for rich social media previews
- ✅ Custom typography (Syne + Space Mono)
- ✅ Mobile responsive design
- ✅ All test cases passing (100%)

## Architecture
- **Backend**: FastAPI (Python), MongoDB, emergentintegrations library
- **Frontend**: React, Tailwind CSS, Lucide icons, Sonner toasts
- **AI**: OpenAI GPT-5.2 via Emergent LLM universal key
- **Design**: Neo-Brutalist with retro-future aesthetic

## Prioritized Backlog
### P0 (Critical) - DONE
- Core prediction flow ✅
- Share functionality ✅

### P1 (Important)
- Save favorite regrets to profile
- "Wall of Shame" - anonymized recent predictions marquee
- Image generation for social cards

### P2 (Nice to Have)
- User accounts for history
- Daily "Regret of the Day" feature
- Leaderboard of most regrettable decisions

## Next Action Items
1. Add image generation for more shareable social cards
2. Implement "Recent Regrets" marquee display
3. Add analytics tracking for popular decision types
