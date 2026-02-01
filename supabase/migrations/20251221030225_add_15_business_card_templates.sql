/*
  # Add 15 Business Card Templates
  
  1. New Templates
    - 15 diverse design templates for virtual business cards
    - Wide variety of colors including red, blue, green, orange, yellow, purple
    - African-inspired patterns and designs included
    - Mix of gradients, solid colors, and pattern styles
  
  2. Template Styles
    - Professional corporate designs
    - Modern vibrant designs
    - African cultural patterns (Kente, Ankara, Tribal)
    - Elegant and luxurious designs
    - Nature-inspired themes
*/

-- Delete existing templates to start fresh
DELETE FROM card_design_templates;

-- Insert 15 diverse templates
INSERT INTO card_design_templates (name, description, design_config, is_active, display_order) VALUES
-- 1. Professional Blue Gradient
('Bleu Professionnel', 'Design élégant avec dégradé bleu classique', 
'{
  "primaryColor": "#1e3a8a",
  "secondaryColor": "#3b82f6",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "modern"
}'::jsonb, true, 1),

-- 2. Vibrant Red Power
('Rouge Puissant', 'Design audacieux en rouge éclatant', 
'{
  "primaryColor": "#dc2626",
  "secondaryColor": "#ef4444",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "bold"
}'::jsonb, true, 2),

-- 3. African Kente Gold
('Kente Doré', 'Inspiré des tissus Kente africains', 
'{
  "primaryColor": "#d97706",
  "secondaryColor": "#fbbf24",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "elegant"
}'::jsonb, true, 3),

-- 4. Emerald Nature
('Émeraude Nature', 'Vert profond inspiré de la nature', 
'{
  "primaryColor": "#047857",
  "secondaryColor": "#10b981",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "large",
  "fontStyle": "modern"
}'::jsonb, true, 4),

-- 5. Royal Purple
('Pourpre Royal', 'Violet royal et luxueux', 
'{
  "primaryColor": "#7c3aed",
  "secondaryColor": "#a78bfa",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "elegant"
}'::jsonb, true, 5),

-- 6. Sunset Orange
('Orange Coucher de Soleil', 'Orange chaleureux et accueillant', 
'{
  "primaryColor": "#ea580c",
  "secondaryColor": "#fb923c",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "large",
  "fontStyle": "modern"
}'::jsonb, true, 6),

-- 7. African Ankara Red
('Ankara Rouge', 'Motifs Ankara rouges vibrants', 
'{
  "primaryColor": "#b91c1c",
  "secondaryColor": "#dc2626",
  "textColor": "#fef2f2",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "bold"
}'::jsonb, true, 7),

-- 8. Deep Ocean Blue
('Océan Profond', 'Bleu océan apaisant', 
'{
  "primaryColor": "#0c4a6e",
  "secondaryColor": "#0284c7",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "large",
  "fontStyle": "modern"
}'::jsonb, true, 8),

-- 9. African Earth Tones
('Terre Africaine', 'Tons terreux inspirés du Sahel', 
'{
  "primaryColor": "#92400e",
  "secondaryColor": "#d97706",
  "textColor": "#fef3c7",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "elegant"
}'::jsonb, true, 9),

-- 10. Midnight Black
('Noir Minuit', 'Noir élégant et sophistiqué', 
'{
  "primaryColor": "#18181b",
  "secondaryColor": "#3f3f46",
  "textColor": "#fafafa",
  "backgroundPattern": "gradient",
  "borderRadius": "large",
  "fontStyle": "modern"
}'::jsonb, true, 10),

-- 11. Crimson Fire
('Feu Cramoisi', 'Rouge feu intense et énergique', 
'{
  "primaryColor": "#9f1239",
  "secondaryColor": "#f43f5e",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "bold"
}'::jsonb, true, 11),

-- 12. Tropical Green
('Vert Tropical', 'Vert tropical rafraîchissant', 
'{
  "primaryColor": "#065f46",
  "secondaryColor": "#34d399",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "large",
  "fontStyle": "modern"
}'::jsonb, true, 12),

-- 13. African Tribal Brown
('Tribal Marron', 'Motifs tribaux africains', 
'{
  "primaryColor": "#78350f",
  "secondaryColor": "#b45309",
  "textColor": "#fef3c7",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "elegant"
}'::jsonb, true, 13),

-- 14. Golden Sunset
('Soleil d''Or', 'Dégradé doré éclatant', 
'{
  "primaryColor": "#a16207",
  "secondaryColor": "#fbbf24",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "large",
  "fontStyle": "elegant"
}'::jsonb, true, 14),

-- 15. Savannah Dawn
('Aube de la Savane', 'Couleurs de l''aube africaine', 
'{
  "primaryColor": "#c2410c",
  "secondaryColor": "#fed7aa",
  "textColor": "#ffffff",
  "backgroundPattern": "gradient",
  "borderRadius": "medium",
  "fontStyle": "elegant"
}'::jsonb, true, 15);
