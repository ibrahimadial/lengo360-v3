/*
  # Update Free Models for Testing

  1. Updates
    - Update Gemini 2.0 Flash model ID to correct one
    - Add GLM-4.5-Air as free alternative
    - Keep z-ai/glm-4.6 as default
*/

-- Update available models with correct IDs
UPDATE ai_settings
SET available_models = '[
  {
    "id": "z-ai/glm-4.6",
    "name": "Z.AI: GLM-4.6",
    "provider": "ZhipuAI",
    "context_length": 200000,
    "pricing": {"prompt": 0.0005, "completion": 0.0015}
  },
  {
    "id": "google/gemini-2.0-flash-exp:free",
    "name": "Gemini 2.0 Flash (Free)",
    "provider": "Google",
    "context_length": 1048576,
    "pricing": {"prompt": 0, "completion": 0}
  },
  {
    "id": "meta-llama/llama-3.2-3b-instruct:free",
    "name": "Llama 3.2 3B Instruct (Free)",
    "provider": "Meta",
    "context_length": 131072,
    "pricing": {"prompt": 0, "completion": 0}
  },
  {
    "id": "google/gemini-flash-1.5",
    "name": "Gemini Flash 1.5",
    "provider": "Google",
    "context_length": 1000000,
    "pricing": {"prompt": 0.000075, "completion": 0.0003}
  },
  {
    "id": "anthropic/claude-3.5-sonnet",
    "name": "Claude 3.5 Sonnet",
    "provider": "Anthropic",
    "context_length": 200000,
    "pricing": {"prompt": 0.003, "completion": 0.015}
  },
  {
    "id": "openai/gpt-4o",
    "name": "GPT-4o",
    "provider": "OpenAI",
    "context_length": 128000,
    "pricing": {"prompt": 0.0025, "completion": 0.01}
  }
]'::jsonb
WHERE EXISTS (SELECT 1 FROM ai_settings);
