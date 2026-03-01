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
    const {
      player_name,
      score,
      accuracy,
      time_elapsed,
      game_mode,
      session_duration_ms,
      secure_token
    } = payload

    // --- 🛡️ ANTI-CHEAT VALIDATIONS ---

    // 1. Honeypot check
    if (secure_token !== 'beaimer_hmn_v1') {
      console.error(`[ANTI-CHEAT] Invalid secure token from ${player_name}`);
      throw new Error('Unauthorized request source');
    }

    // 2. Basic Format Validations
    if (!player_name || player_name.length > 10) throw new Error('Invalid name length');
    if (typeof score !== 'number' || score < 0) throw new Error('Invalid score format');
    if (typeof accuracy !== 'number' || accuracy < 0 || accuracy > 100) throw new Error('Invalid accuracy');

    // 3. Performance Analysis (Superhuman Speed)
    const durationSec = (session_duration_ms || 1) / 1000;
    const hitsPerSecond = score / durationSec;

    // Most humans top at 4-5 clicks per second in Aim Trainers. 
    // 8 is extremely high even for pros. 12+ is definitely a macro or bot.
    if (hitsPerSecond > 12 && score > 20) {
      console.error(`[ANTI-CHEAT] Suspicious speed: ${hitsPerSecond.toFixed(2)} hits/sec`);
      throw new Error('Anomalous performance detected (Too fast)');
    }

    // 4. "God Mode" Accuracy Check
    // 100% accuracy is possible in short bursts, but in long sessions (50+ hits) it's a huge red flag.
    if (accuracy === 100 && score > 60) {
      console.error(`[ANTI-CHEAT] Suspicious 100% accuracy with high score: ${score}`);
      throw new Error('Anomalous accuracy detected');
    }

    // 5. Impossible Timing
    // Minimum 100ms per hit is the absolute physical limit of human reaction + movement.
    const msPerHit = session_duration_ms / (score || 1);
    if (score > 10 && msPerHit < 100) {
      console.error(`[ANTI-CHEAT] Impossible click interval: ${msPerHit.toFixed(2)} ms/hit`);
      throw new Error('Inconsistent timing detected');
    }

    // 6. Qualification Check (Only Top 100)
    // Avoid filling DB with useless tiny scores from bots
    if (score < 5) throw new Error('Score too low to qualify for world ranking');

    // --- ✅ DATABASE INSERTION ---
    const { data, error } = await supabaseClient
      .from('leaderboard')
      .insert([
        {
          player_name,
          score,
          accuracy,
          time_elapsed,
          game_mode
        }
      ])
      .select()

    if (error) throw error

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
