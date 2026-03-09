from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import random

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# LLM Integration
from emergentintegrations.llm.chat import LlmChat, UserMessage

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Example decisions for random button
EXAMPLE_DECISIONS = [
    "Texting my ex at 2am",
    "Buying crypto because my barber recommended it",
    "Eating gas station sushi",
    "Getting matching tattoos on a first date",
    "Replying 'k' to my boss",
    "Skipping leg day... again",
    "Dying my hair after watching one YouTube tutorial",
    "Sending that risky email without proofreading",
    "Trusting a fart after Taco Tuesday",
    "Clicking 'unsubscribe' on that sketchy email",
    "Telling my partner what I really think of their cooking",
    "Wearing white to eat spaghetti",
    "Starting a new Netflix series at midnight on a worknight",
    "Lending money to that friend who 'definitely' pays back",
    "Saying 'I'll remember it' instead of writing it down"
]

# Models
class RegretRequest(BaseModel):
    decision: str = Field(..., min_length=1, max_length=500)

class RegretResponse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    decision: str
    regret_score: int
    severity: str
    future_message: str
    timestamp: str

class ExampleDecision(BaseModel):
    decision: str

# Helper function to determine severity
def get_severity(score: int) -> str:
    if score <= 20:
        return "Safe Choice"
    elif score <= 40:
        return "Mild Mistake"
    elif score <= 60:
        return "Questionable"
    elif score <= 80:
        return "Bad Idea"
    else:
        return "Catastrophic Life Decision"

# Routes
@api_router.get("/")
async def root():
    return {"message": "Future Regerts API - Consulting your future self since 2026"}

@api_router.get("/example-decision", response_model=ExampleDecision)
async def get_example_decision():
    """Get a random example decision"""
    return ExampleDecision(decision=random.choice(EXAMPLE_DECISIONS))

@api_router.post("/predict-regret", response_model=RegretResponse)
async def predict_regret(request: RegretRequest):
    """Generate a humorous regret prediction for a decision"""
    try:
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise HTTPException(status_code=500, detail="LLM API key not configured")
        
        # Initialize LLM chat
        chat = LlmChat(
            api_key=api_key,
            session_id=f"regret-{uuid.uuid4()}",
            system_message="""You are the "Future Regerts Department" - a sarcastic, witty AI from the future that reviews people's current decisions and predicts their regret level. You speak as "Future You" delivering a report about the decision.

Your responses must be:
1. Humorous and slightly dark/sarcastic
2. Written as if you're from the future looking back at this decision
3. Include specific (made up) consequences that are funny but relatable
4. Reference pop culture, common life experiences, or absurd outcomes

Output format (STRICT JSON):
{
    "regret_score": <number 0-100>,
    "message": "<2-4 sentences from Future You, speaking directly to the person. Be creative and funny. Reference specific consequences.>"
}

Examples of good messages:
- "Hello from 3 weeks later. You did it. The cat now owns your apartment and you're sleeping on the couch. Worth it? Absolutely not."
- "Greetings from tomorrow morning. The hangover is spectacular. You texted your boss 'you up?' at 2am. Your resignation letter wrote itself."
- "Future dispatch: Day 47 of the 'temporary' diet. You've achieved enlightenment. Also you fainted at a steakhouse. Mixed results."

Be creative! Don't repeat the same patterns."""
        ).with_model("openai", "gpt-5.2")
        
        # Create user message
        user_message = UserMessage(
            text=f'Analyze this decision and predict the regret level: "{request.decision}"'
        )
        
        # Get response
        response = await chat.send_message(user_message)
        
        # Parse the response
        import json
        try:
            # Try to extract JSON from response
            response_text = response.strip()
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0]
            
            result = json.loads(response_text)
            regret_score = min(100, max(0, int(result.get("regret_score", 50))))
            future_message = result.get("message", "Future me is speechless. That's never good.")
        except (json.JSONDecodeError, KeyError, ValueError):
            # Fallback if parsing fails
            regret_score = random.randint(40, 85)
            future_message = f"Communication from the future is garbled, but one thing is clear: reconsider '{request.decision}'. The timeline thanks you."
        
        severity = get_severity(regret_score)
        
        # Create response object
        regret_response = RegretResponse(
            decision=request.decision,
            regret_score=regret_score,
            severity=severity,
            future_message=future_message,
            timestamp=datetime.now(timezone.utc).isoformat()
        )
        
        # Store in database (optional - for analytics)
        doc = regret_response.model_dump()
        await db.regret_predictions.insert_one(doc)
        
        return regret_response
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error predicting regret: {e}")
        raise HTTPException(status_code=500, detail="Failed to consult Future You. The timeline is experiencing issues.")

@api_router.get("/recent-regrets", response_model=List[RegretResponse])
async def get_recent_regrets():
    """Get recent regret predictions for the public feed"""
    predictions = await db.regret_predictions.find(
        {}, 
        {"_id": 0}
    ).sort("timestamp", -1).limit(20).to_list(20)
    return predictions

@api_router.get("/leaderboard", response_model=List[RegretResponse])
async def get_leaderboard():
    """Get top 10 highest regret scores - the Hall of Shame"""
    predictions = await db.regret_predictions.find(
        {}, 
        {"_id": 0}
    ).sort("regret_score", -1).limit(10).to_list(10)
    return predictions

@api_router.get("/regret/{regret_id}", response_model=RegretResponse)
async def get_regret_by_id(regret_id: str):
    """Get a specific regret prediction by ID for shareable links"""
    prediction = await db.regret_predictions.find_one(
        {"id": regret_id},
        {"_id": 0}
    )
    if not prediction:
        raise HTTPException(status_code=404, detail="Regret not found")
    return prediction

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
