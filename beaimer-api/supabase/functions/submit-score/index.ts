import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const payload = await req.json()
    console.log("DEBUG: Payload received:", JSON.stringify(payload));

    const {
      player_name,
      score,
      accuracy,
      time_elapsed,
      game_mode,
      session_duration_ms,
      secure_token
    } = payload

    // --- 🛡️ TEMPORARY MINIMAL VALIDATIONS ---

    // 1. Honeypot check (Essential)
    if (secure_token !== 'beaimer_hmn_v1') {
      throw new Error('Unauthorized request source');
    }

    // 2. Data Type Validations (Essential for DB)
    if (!player_name || player_name.length > 15) throw new Error('Invalid name');
    if (typeof score !== 'number') throw new Error('Score must be a number');
    if (typeof accuracy !== 'number') throw new Error('Accuracy must be a number');

    // 3. Prevent empty data
    if (score < 1) throw new Error('Score too low');

    // --- ✅ DATABASE INSERTION ---
    console.log(`DEBUG: Attempting DB insert for ${player_name} (${score} hits)`);

    const { data, error } = await supabaseClient
      .from('leaderboard')
      .insert([
        {
          player_name: String(player_name),
          score: Number(score),
          accuracy: Number(accuracy),
          time_elapsed: String(time_elapsed),
          game_mode: String(game_mode || 'Standard')
        }
      ])
      .select()

    if (error) {
      console.error("DEBUG: Database Error:", JSON.stringify(error));
      throw new Error(`Database Error: ${error.message}`);
    }

    console.log("DEBUG: Insert successful!");

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error("DEBUG: Request failed:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
