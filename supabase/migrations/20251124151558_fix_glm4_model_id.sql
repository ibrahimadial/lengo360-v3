/*
  # Fix GLM-4.6 Model ID

  1. Updates
    - Correct the model ID from 'zhipuai/glm-4-plus' to 'z-ai/glm-4.6'
    - Update all references in ai_settings
*/

-- Update the model ID in available_models and default_model
UPDATE ai_settings
SET 
  default_model = 'z-ai/glm-4.6',
  available_models = jsonb_set(
    jsonb_set(
      available_models,
      '{0,id}',
      '"z-ai/glm-4.6"'
    ),
    '{0}',
    jsonb_build_object(
      'id', 'z-ai/glm-4.6',
      'name', 'Z.AI: GLM-4.6',
      'provider', 'ZhipuAI',
      'context_length', 200000,
      'pricing', jsonb_build_object('prompt', 0.0005, 'completion', 0.0015)
    )
  )
WHERE EXISTS (SELECT 1 FROM ai_settings);
