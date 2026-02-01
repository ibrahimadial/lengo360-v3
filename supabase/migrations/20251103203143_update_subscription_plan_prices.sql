/*
  # Update Subscription Plan Prices

  1. Changes
    - Update prices for all plans:
      - Découverte: 17 000 GNF/mois (170 000 GNF/an)
      - Connect: 50 000 GNF/mois (500 000 GNF/an)
      - Business: 127 000 GNF/mois (1 270 000 GNF/an)
      - Premium: 275 000 GNF/mois (2 750 000 GNF/an)
*/

UPDATE subscription_plans
SET 
  price_monthly = 17000,
  price_yearly = 170000
WHERE name = 'Découverte';

UPDATE subscription_plans
SET 
  price_monthly = 50000,
  price_yearly = 500000
WHERE name = 'Connect';

UPDATE subscription_plans
SET 
  price_monthly = 127000,
  price_yearly = 1270000
WHERE name = 'Business';

UPDATE subscription_plans
SET 
  price_monthly = 275000,
  price_yearly = 2750000
WHERE name = 'Premium';
