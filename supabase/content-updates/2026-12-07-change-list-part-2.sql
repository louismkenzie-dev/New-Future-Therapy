-- Esther's and Laura's change list (7 Dec 2026), part 2: run once the pull
-- request with the new sharing and worksheet code is live (it needs that
-- code: tick-box headings, italics, and per-person Questions Together).
-- Each update only runs while the lesson still holds the old content, and
-- every change keeps a restore point in lesson history.
-- Undo: 2026-12-07-change-list-part-2.rollback.sql
begin;

-- A5. Module 1 Part 1, Questions Together: Laura's new intro, the four steps removed.
update course_lessons
set blocks = jsonb_set(blocks #- '{10,together,steps}', '{10,together,intro}',
  to_jsonb('Take some time to answer these questions on your own first. Then come together and share your answers, remember to refresh your screen so you can see your partners answers.  Take turns listening and spend some time talking about what stood out to each of you.'::text))
where id = 'in-the-beginning'
  and blocks #>> '{10,kind}' = 'pairedReflection'
  and blocks #>> '{10,together,intro}' like 'Once you have both completed your four individual reflection questions%';

-- D5. Module 2 Part 3, screen 5: Esther's worksheet, word for word. Field ids
-- are kept so saved answers stay attached; options no longer listed simply
-- stop showing (saved ticks are not deleted).
update course_lessons l
set blocks = jsonb_set(l.blocks, array[(x.ord - 1)::text],
  (l.blocks -> (x.ord::int - 1)) || '{"title": "Our Regulation and Reconnection Plan", "intro": "Using what you have learnt throughout this module, take some time to explore what helps you regulate individually and what might help you reconnect as a couple.\n\nChoose from the suggested activities below or add your own ideas. You may already know what works for you, or you might want to experiment with something new.\n\nComplete this worksheet individually first, then share the reflections you feel comfortable sharing so that you can build your plan together.\n\nThese are suggestions to explore. What helps you may depend on your nervous system state, your circumstances and your individual needs.", "fields": [{"id": "symp-self-list", "type": "choices", "label": "When I notice I am becoming activated, I can…", "options": ["*Movement and physical activity*", "Go for a walk", "Go for a run", "Exercise", "Shake out my hands and arms", "Put on some music and dance", "Practise yoga", "Rock gently", "Yawn, sigh or stretch", "*Breathing and grounding*", "Slow my breathing, allowing for a slightly longer exhale if comfortable", "Remind myself of the date, where I am and that I am here now", "Splash cool water on my hands and face", "Hum or sing", "Get some fresh air", "Spend some time in nature", "Listen to birds or other natural sounds", "*Reducing stimulation and finding comfort*", "Listen to calming music", "Reduce noise and stimulation", "Put my phone down for a while", "Sit somewhere quiet", "Take a shower or have a bath", "Make a cup of tea", "Hold or stroke a pet", "Use a scent I associate with comfort", "Rest", "*Recognising my thoughts and feelings*", "Delay important decisions until I feel more settled", "Remind myself, “I do not have to solve this right now”", "Remind myself, “My nervous system is responding; I can give myself time”", "Name the state: “I am noticing I am becoming activated”", "Name the emotion I am experiencing", "Journal or write", "*Connection and everyday activities*", "Ask for a hug", "Phone someone I feel comfortable with", "Watch something funny", "Look at photographs that bring me comfort", "Draw or colour", "Cook", "Garden"], "section": "In Sympathetic (Fight or Flight)"}, {"id": "symp-self", "type": "text", "label": "Anything else I can do, in my own words…"}, {"id": "symp-partner", "type": "text", "label": "When you notice I am becoming activated, it may help if you…", "hint": "Think about what you find supportive from your partner. This might include their tone of voice, offering reassurance, giving you space or asking what you need."}, {"id": "symp-together", "type": "text", "label": "What activities might help us co-regulate and find our way back to connection?", "hint": "Think about what you could do together that feels supportive and comfortable for both of you."}, {"id": "dorsal-self-list", "type": "choices", "label": "When I notice I am moving towards shutdown or disconnection, I can…", "options": ["*Gentle movement and activation*", "Get up and gently move around", "Go for a short walk", "Gently stretch", "Practise gentle yoga", "Rock gently", "Put on some music and move", "Spend some time outdoors", "Get some natural daylight", "*Grounding and sensory awareness*", "Remind myself of the date, where I am and that I am here now", "Notice the things I can see, hear, smell and touch", "Notice my feet making contact with the ground", "Take a shower", "Hum or sing", "Listen to uplifting music", "Use a scent I associate with comfort", "Notice the temperature of the air around me", "*Looking after my physical needs*", "Have something to eat", "Drink a glass of water", "Make a warm drink", "Change into comfortable clothes", "Check whether I need some rest", "Take a few comfortable, natural breaths", "*Recognising my thoughts and feelings*", "Name the state: “I am noticing I am becoming disconnected”", "Name the emotion or sensation I am experiencing", "Remind myself, “I do not have to solve everything right now”", "Remind myself, “I can take one small step at a time”", "Delay important decisions until I feel more present", "Journal or write, if this feels helpful", "*Connection and everyday activities*", "Sit with someone I feel comfortable with", "Phone someone I trust", "Ask for a hug", "Hold or stroke a pet", "Look at photographs that bring me comfort", "Watch something funny or uplifting", "Draw or colour", "Cook something simple", "Spend some time gardening", "Do one small, manageable everyday task"], "section": "In Dorsal Vagal (Shutdown and Disconnection)"}, {"id": "dorsal-self", "type": "text", "label": "Anything else I can do, in my own words…"}, {"id": "dorsal-partner", "type": "text", "label": "When you notice I am moving towards shutdown or disconnection, it may help if you…", "hint": "Think about what helps you feel supported without feeling pressured to talk, respond or reconnect before you are ready."}, {"id": "dorsal-together", "type": "text", "label": "What activities might help us co-regulate and find our way back to connection?", "hint": "Think about small ways of reconnecting that feel manageable and comfortable for both of you."}], "closing": {"heading": "Remember", "body": "Your regulation and reconnection plan is not a fixed set of rules. You can revisit it, adapt it and add to it as you learn more about yourselves and each other.\n\nYou can support each other’s regulation without becoming responsible for it.", "question": "", "pull": ""}}'::jsonb)
from (select ord from course_lessons, jsonb_array_elements(blocks) with ordinality e(b, ord)
      where id = 'regulation-and-reconnection-plan' and b->>'exerciseId' = 'm2-regulation-reconnection-plan'
        and b #>> '{fields,1,label}' = 'Anything else I can do, in my own words') x
where l.id = 'regulation-and-reconnection-plan';

-- F3. Module 4 Part 1, screen 9: Esther's closing line, in italics.
update course_lessons l
set blocks = jsonb_set(l.blocks, array[(x.ord - 1)::text, 'closing'], to_jsonb('*Understanding what feels like a deposit to each of you can help you invest in your relationship in ways that are meaningful to both of you.*'::text))
from (select ord from course_lessons, jsonb_array_elements(blocks) with ordinality e(b, ord)
      where id = 'communication-part-1' and b->>'exerciseId' = 'm4-what-feels-like-a-deposit'
        and coalesce(b->>'closing', '') = '') x
where l.id = 'communication-part-1';

-- C. Module 4 Part 4 (left out of part 1 while Esther was editing it).
update course_lessons
set blocks = replace(blocks::text, '"title": "Couple Conversation', '"title": "Questions Together')::jsonb
where id = 'communication-part-4' and blocks::text like '%"title": "Couple Conversation%';

commit;
