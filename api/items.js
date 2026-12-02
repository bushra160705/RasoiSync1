import { getPool, ensureSchema } from './db.js';

const VALID_DAYS = new Set([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]);

const VALID_STATUSES = new Set(['Planned', 'Cooked']);

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
}

function buildFallbackAiRecipe(ingredients) {
  const list = ingredients.slice(0, 6);
  const primary = list[0] || 'Pantry Staples';
  const secondary = list[1] || 'Spices';
  const hasChickenOrEgg = list.some((i) => /chicken|egg/i.test(i));
  const hasPaneer = list.some((i) => /paneer/i.test(i));
  const dietaryTag = hasChickenOrEgg || hasPaneer ? 'High-Protein' : 'Hostel One-Pot';

  return {
    title: `Zero-Waste ${primary} & ${secondary} Skillet`,
    cookTimeMins: Math.min(25, 10 + list.length * 2),
    dietaryTag,
    estimatedSavingsInr: 140 + list.length * 15,
    zeroWasteTip: `Use stems, peels, or leftover portions of ${list.join(', ')} in a single pan to avoid refrigerator spoilage.`,
    steps: [
      `Prep and finely chop ${list.join(', ')} into uniform bite-sized pieces for even cooking.`,
      `Heat 1 tbsp oil in a pan or electric kettle-safe skillet; sear ${primary} first for 3 minutes until aromatic.`,
      `Fold in ${list.slice(1).join(', ') || 'seasonings'} with salt, turmeric, and chili flakes; toss on medium heat for 6–8 minutes.`,
      `Cover for 2 minutes to steam through, then serve hot directly from the pan.`,
    ].join(' '),
    source: 'fallback',
  };
}

async function handleAiChef(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const selectedIngredients = normalizeStringArray(body.selectedIngredients);

  if (selectedIngredients.length === 0) {
    return res.status(400).json({
      error: 'Select at least one pantry ingredient before generating an AI meal.',
    });
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return res.status(200).json({ recipe: buildFallbackAiRecipe(selectedIngredients) });
  }

  try {
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.5,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a practical Indian hostel & busy-professional chef. Invent a zero-waste recipe using ONLY the provided pantry ingredients (plus basic oil/salt/water/spices). Return strict JSON with keys: title (string), cookTimeMins (integer 8-35), dietaryTag (one of "Pure Veg", "High-Protein", "Hostel One-Pot"), estimatedSavingsInr (integer 100-280), zeroWasteTip (1 concise sentence), steps (concise step-by-step paragraph string). No emojis.',
          },
          {
            role: 'user',
            content: `Pantry ingredients available: ${selectedIngredients.join(', ')}`,
          },
        ],
      }),
    });

    if (!groqResponse.ok) {
      throw new Error(`Groq API responded with ${groqResponse.status}`);
    }

    const data = await groqResponse.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Empty Groq response');
    }

    const parsed = JSON.parse(content);
    const title = typeof parsed.title === 'string' && parsed.title.trim()
      ? parsed.title.trim()
      : `Zero-Waste ${selectedIngredients[0]} Bowl`;
    const cookTimeMins = Number.isFinite(Number(parsed.cookTimeMins))
      ? Math.max(5, Math.min(45, Math.round(Number(parsed.cookTimeMins))))
      : 15;
    const allowedTags = new Set(['Pure Veg', 'High-Protein', 'Hostel One-Pot']);
    const dietaryTag = allowedTags.has(parsed.dietaryTag) ? parsed.dietaryTag : 'Hostel One-Pot';
    const estimatedSavingsInr = Number.isFinite(Number(parsed.estimatedSavingsInr))
      ? Math.max(80, Math.round(Number(parsed.estimatedSavingsInr)))
      : 160;
    const zeroWasteTip = typeof parsed.zeroWasteTip === 'string' && parsed.zeroWasteTip.trim()
      ? parsed.zeroWasteTip.trim()
      : 'Store any remaining chopped prep in an airtight box for tomorrow.';
    const steps = Array.isArray(parsed.steps)
      ? parsed.steps.join(' ')
      : typeof parsed.steps === 'string' && parsed.steps.trim()
        ? parsed.steps.trim()
        : buildFallbackAiRecipe(selectedIngredients).steps;

    return res.status(200).json({
      recipe: {
        title,
        cookTimeMins,
        dietaryTag,
        estimatedSavingsInr,
        zeroWasteTip,
        steps,
        source: 'groq',
      },
    });
  } catch (err) {
    console.warn('Groq AI fallback triggered:', err.message);
    return res.status(200).json({ recipe: buildFallbackAiRecipe(selectedIngredients) });
  }
}

export default async function handler(req, res) {
  try {
    const method = req.method?.toUpperCase();
    const action = typeof req.query?.action === 'string'
      ? req.query.action.trim()
      : typeof req.body?.action === 'string'
        ? req.body.action.trim()
        : '';

    if (method === 'POST' && action === 'ai-chef') {
      return await handleAiChef(req, res);
    }

    await ensureSchema();
    const pool = getPool();

    if (method === 'GET') {
      const type = typeof req.query?.type === 'string' ? req.query.type.trim() : 'all';

      if (type === 'meal_plans') {
        const { rows } = await pool.query(
          'SELECT id, recipe_title, matched_ingredients, missing_ingredients, cook_time_mins, dietary_tag, day_of_week, estimated_savings_inr, status, created_at FROM meal_plans ORDER BY created_at DESC'
        );
        return res.status(200).json({ mealPlans: rows });
      }

      if (type === 'shopping_list') {
        const { rows } = await pool.query(
          'SELECT id, ingredient_name, recipe_source, bought, created_at FROM shopping_list ORDER BY bought ASC, created_at DESC'
        );
        return res.status(200).json({ shoppingList: rows });
      }

      const [mealResult, shoppingResult] = await Promise.all([
        pool.query(
          'SELECT id, recipe_title, matched_ingredients, missing_ingredients, cook_time_mins, dietary_tag, day_of_week, estimated_savings_inr, status, created_at FROM meal_plans ORDER BY created_at DESC'
        ),
        pool.query(
          'SELECT id, ingredient_name, recipe_source, bought, created_at FROM shopping_list ORDER BY bought ASC, created_at DESC'
        ),
      ]);

      return res.status(200).json({
        mealPlans: mealResult.rows,
        shoppingList: shoppingResult.rows,
      });
    }

    if (method === 'POST') {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const type = typeof body.type === 'string' ? body.type.trim() : 'meal_plan';

      if (type === 'meal_plan') {
        const recipeTitle = typeof body.recipe_title === 'string' ? body.recipe_title.trim() : '';
        const dietaryTag = typeof body.dietary_tag === 'string' ? body.dietary_tag.trim() : '';
        const dayOfWeek = typeof body.day_of_week === 'string' ? body.day_of_week.trim() : '';
        const cookTimeMins = Number(body.cook_time_mins);
        const estimatedSavingsInr = Number(body.estimated_savings_inr ?? 0);
        const matchedIngredients = normalizeStringArray(body.matched_ingredients);
        const missingIngredients = normalizeStringArray(body.missing_ingredients);

        if (!recipeTitle || !dietaryTag || !VALID_DAYS.has(dayOfWeek) || !Number.isFinite(cookTimeMins) || cookTimeMins <= 0) {
          return res.status(400).json({
            error: 'Invalid meal plan payload. Provide recipe_title, dietary_tag, valid day_of_week, and positive cook_time_mins.',
          });
        }

        const safeSavings = Number.isFinite(estimatedSavingsInr) && estimatedSavingsInr >= 0
          ? Math.round(estimatedSavingsInr)
          : 0;

        const { rows } = await pool.query(
          `INSERT INTO meal_plans (
            recipe_title,
            matched_ingredients,
            missing_ingredients,
            cook_time_mins,
            dietary_tag,
            day_of_week,
            estimated_savings_inr,
            status
          ) VALUES ($1, $2::jsonb, $3::jsonb, $4, $5, $6, $7, $8)
          RETURNING id, recipe_title, matched_ingredients, missing_ingredients, cook_time_mins, dietary_tag, day_of_week, estimated_savings_inr, status, created_at`,
          [
            recipeTitle,
            JSON.stringify(matchedIngredients),
            JSON.stringify(missingIngredients),
            Math.round(cookTimeMins),
            dietaryTag,
            dayOfWeek,
            safeSavings,
            'Planned',
          ]
        );

        return res.status(201).json({ mealPlan: rows[0] });
      }

      if (type === 'shopping_items') {
        const rawItems = Array.isArray(body.items)
          ? body.items
          : typeof body.ingredient_name === 'string'
            ? [{ ingredient_name: body.ingredient_name, recipe_source: body.recipe_source }]
            : [];

        const cleanedItems = rawItems
          .map((item) => ({
            ingredient_name: typeof item?.ingredient_name === 'string' ? item.ingredient_name.trim() : '',
            recipe_source: typeof item?.recipe_source === 'string' && item.recipe_source.trim()
              ? item.recipe_source.trim()
              : 'Pantry Plan',
          }))
          .filter((item) => item.ingredient_name.length > 0);

        if (cleanedItems.length === 0) {
          return res.status(400).json({ error: 'Provide at least one valid ingredient_name to add.' });
        }

        const existingRes = await pool.query('SELECT LOWER(ingredient_name) AS name_lower FROM shopping_list');
        const existingSet = new Set(existingRes.rows.map((r) => r.name_lower));

        const added = [];
        let skipped = 0;

        for (const item of cleanedItems) {
          const key = item.ingredient_name.toLowerCase();
          if (existingSet.has(key)) {
            skipped += 1;
            continue;
          }
          existingSet.add(key);
          const { rows } = await pool.query(
            `INSERT INTO shopping_list (ingredient_name, recipe_source, bought)
             VALUES ($1, $2, FALSE)
             RETURNING id, ingredient_name, recipe_source, bought, created_at`,
            [item.ingredient_name, item.recipe_source]
          );
          added.push(rows[0]);
        }

        return res.status(201).json({ added, skipped });
      }

      return res.status(400).json({ error: 'Unsupported POST type.' });
    }

    if (method === 'PATCH') {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const type = typeof body.type === 'string' ? body.type.trim() : '';
      const id = Number(body.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Valid numeric id is required.' });
      }

      if (type === 'meal_plan') {
        const status = typeof body.status === 'string' ? body.status.trim() : null;
        const dayOfWeek = typeof body.day_of_week === 'string' ? body.day_of_week.trim() : null;

        if (status && !VALID_STATUSES.has(status)) {
          return res.status(400).json({ error: 'Invalid status. Must be Planned or Cooked.' });
        }
        if (dayOfWeek && !VALID_DAYS.has(dayOfWeek)) {
          return res.status(400).json({ error: 'Invalid day_of_week.' });
        }
        if (!status && !dayOfWeek) {
          return res.status(400).json({ error: 'Provide status or day_of_week to update.' });
        }

        const { rows } = await pool.query(
          `UPDATE meal_plans
           SET status = COALESCE($1, status),
               day_of_week = COALESCE($2, day_of_week)
           WHERE id = $3
           RETURNING id, recipe_title, matched_ingredients, missing_ingredients, cook_time_mins, dietary_tag, day_of_week, estimated_savings_inr, status, created_at`,
          [status, dayOfWeek, id]
        );

        if (rows.length === 0) {
          return res.status(404).json({ error: 'Meal plan not found.' });
        }

        return res.status(200).json({ mealPlan: rows[0] });
      }

      if (type === 'shopping_item') {
        if (typeof body.bought !== 'boolean') {
          return res.status(400).json({ error: 'Boolean bought field is required.' });
        }

        const { rows } = await pool.query(
          `UPDATE shopping_list
           SET bought = $1
           WHERE id = $2
           RETURNING id, ingredient_name, recipe_source, bought, created_at`,
          [body.bought, id]
        );

        if (rows.length === 0) {
          return res.status(404).json({ error: 'Shopping item not found.' });
        }

        return res.status(200).json({ shoppingItem: rows[0] });
      }

      return res.status(400).json({ error: 'Unsupported PATCH type.' });
    }

    if (method === 'DELETE') {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const type = typeof req.query?.type === 'string'
        ? req.query.type.trim()
        : typeof body.type === 'string'
          ? body.type.trim()
          : '';
      const clearBought = req.query?.clearBought === 'true' || body.clearBought === true;

      if (type === 'shopping_item' && clearBought) {
        const { rowCount } = await pool.query('DELETE FROM shopping_list WHERE bought = TRUE');
        return res.status(200).json({ deletedCount: rowCount });
      }

      const id = Number(req.query?.id ?? body.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Valid numeric id is required.' });
      }

      if (type === 'meal_plan') {
        const { rowCount } = await pool.query('DELETE FROM meal_plans WHERE id = $1', [id]);
        if (rowCount === 0) {
          return res.status(404).json({ error: 'Meal plan not found.' });
        }
        return res.status(200).json({ deletedId: id });
      }

      if (type === 'shopping_item') {
        const { rowCount } = await pool.query('DELETE FROM shopping_list WHERE id = $1', [id]);
        if (rowCount === 0) {
          return res.status(404).json({ error: 'Shopping item not found.' });
        }
        return res.status(200).json({ deletedId: id });
      }

      return res.status(400).json({ error: 'Unsupported DELETE type.' });
    }

    res.setHeader('Allow', ['GET', 'POST', 'PATCH', 'DELETE']);
    return res.status(405).json({ error: `Method ${method} not allowed.` });
  } catch (err) {
    console.error('API /api/items error:', err);
    return res.status(500).json({
      error: err?.message || 'Internal server error.',
      mealPlans: [],
      shoppingList: [],
    });
  }
}
