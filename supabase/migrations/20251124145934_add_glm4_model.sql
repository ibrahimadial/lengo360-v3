/*
  # Add Z.AI GLM-4.6 Model to AI Settings

  1. Updates
    - Add GLM-4.6 model to available_models in ai_settings
    - Set GLM-4.6 as the default model

  2. Notes
    - GLM-4.6 is a powerful Chinese AI model via OpenRouter
    - Competitive pricing and performance
*/

-- Add GLM-4.6 model to available models
UPDATE ai_settings
SET 
  default_model = 'zhipuai/glm-4-plus',
  available_models = jsonb_insert(
    available_models,
    '{0}',
    '{
      "id": "zhipuai/glm-4-plus",
      "name": "Z.AI: GLM-4.6",
      "provider": "ZhipuAI",
      "context_length": 128000,
      "pricing": {"prompt": 0.0005, "completion": 0.0015}
    }'::jsonb
  )
WHERE EXISTS (SELECT 1 FROM ai_settings);
