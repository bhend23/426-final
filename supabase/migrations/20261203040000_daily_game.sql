-- The daily game: 7 prompts that get filthier as the night goes on.
alter table public.prompts add column spice smallint not null default 1
  check (spice between 1 and 3);

-- Today's round id. Null when nobody opened the group before 6 PM.
create or replace function public.get_or_create_round(gid uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tz text := private.game_timezone();
  today date;
  deadline timestamptz;
  rid uuid;
begin
  if not private.is_group_member(gid) then raise exception 'Not a member of this group'; end if;
  today := (now() at time zone tz)::date;
  select id into rid from public.rounds where group_id = gid and round_date = today;
  if found then return rid; end if;

  deadline := (today + time '18:00') at time zone tz;
  if now() >= deadline then return null; end if;

  insert into public.rounds (group_id, round_date, answer_deadline, voting_deadline)
    values (gid, today, deadline, (today + 1)::timestamp at time zone tz)
    on conflict (group_id, round_date) do nothing returning id into rid;
  if rid is null then -- another member created it at the same moment
    select id into rid from public.rounds where group_id = gid and round_date = today;
    return rid;
  end if;

  -- 7 prompts, from mild to filthy: 2, 3 and 2 of each level, taking never-used
  -- ones first, then least recently used. Other levels fill in if one runs short.
  insert into public.round_prompts (round_id, prompt_id, position)
  select rid, p.id, row_number() over (order by p.spice, random())
  from (
    select ranked.id, ranked.spice
    from (
      select pr.id, pr.spice, row_number() over (
        partition by pr.spice order by u.last_used nulls first, random()) as n
      from public.prompts pr
      left join (
        select rp.prompt_id, max(r.round_date) as last_used
        from public.round_prompts rp join public.rounds r on r.id = rp.round_id
        where r.group_id = gid group by rp.prompt_id
      ) u on u.prompt_id = pr.id
    ) ranked
    order by ranked.n <= case ranked.spice when 2 then 3 else 2 end desc, ranked.n
    limit 7
  ) p;
  return rid;
end $$;

-- The prompts, also in supabase/seed.sql. Add more in a new migration.
insert into public.prompts (text, spice) values
  ('The worst thing to say on a first date', 1),
  ('A terrible name for a pet goldfish', 1),
  ('The worst possible wedding toast opener', 1),
  ('A rejected ice cream flavor', 1),
  ('The last thing you want to hear your pilot say', 1),
  ('A bad slogan for a dentist', 1),
  ('Something you should never Google at work', 1),
  ('The worst superpower', 1),
  ('A terrible name for a boat', 1),
  ('What your dog is actually thinking', 1),
  ('The worst thing to shout in a library', 1),
  ('A crime that should be legal for one day', 1),
  ('The title of your autobiography', 1),
  ('A rejected Olympic sport', 1),
  ('The worst gift for a 5-year-old', 1),
  ('Why I was late: ____', 1),
  ('A terrible tattoo to get on your forehead', 1),
  ('The worst theme for a birthday party', 1),
  ('Something you don''t want to find in your couch', 1),
  ('A bad name for a band', 1),
  ('The worst advice to give a college freshman', 1),
  ('What aliens would say after visiting Earth', 1),
  ('A surprising thing to put on a resume', 1),
  ('The worst way to quit a job', 1),
  ('My villain origin story: ____', 1),
  ('A terrible pickup line', 1),
  ('The real reason dinosaurs went extinct', 1),
  ('A product that should never be sold used', 1),
  ('The worst thing to bring to a potluck', 1),
  ('A horrible name for a perfume', 1),
  ('What''s really in the dining hall mystery meat', 1),
  ('The worst thing to hear from your surgeon', 1),
  ('A bad time to laugh', 1),
  ('An app nobody asked for', 1),
  ('The worst roommate rule', 1),
  ('A sign you are officially old', 1),
  ('The worst text to accidentally send your mom', 1),
  ('A rejected Disney sequel', 1),
  ('Something you can say at both a funeral and a gym', 1),
  ('A world record only I could hold', 1),
  ('The worst fortune cookie message', 1),
  ('A terrible new national holiday', 1),
  ('The house special is called "____" and it tastes like regret.', 1),
  ('My drunk alter ego is named ____.', 1),
  ('What really happened to my other shoe: ____.', 1),
  ('The worst bar trivia team name: ____.', 1),
  ('The jukebox only plays songs about ____.', 1),
  ('The bouncer took one look at me and said, "____."', 1),
  ('My fake ID says my name is ____.', 1),
  ('The worst karaoke song to sing while crying: ____.', 1),
  ('I lost a bet, so now I have to ____.', 1),
  ('My LinkedIn headline, if I were honest: ____.', 1),
  ('My family doesn''t talk about ____ at Thanksgiving.', 1),
  ('My dad went out for milk and found ____.', 1),
  ('My inheritance turned out to be ____.', 1),
  ('My tombstone will read, "Died doing ____."', 1),
  ('My midlife crisis will be ____.', 1),
  ('The most unhinged thing to bring to a potluck: ____.', 1),
  ('Our group chat would be canceled over ____.', 1),
  ('This friend group has a rule against ____.', 1),
  ('Every friend group has one person who ____.', 1),
  ('The trip to Vegas cost me ____.', 1),
  ('The hotel charged us extra for ____.', 1),
  ('I got this tattoo of ____ while blackout drunk.', 1),
  ('Aliens came to Earth, saw ____, and left.', 1),
  ('The next president ran entirely on ____.', 1),
  ('This bar''s one-star review: "____."', 1),
  ('The bar''s new slogan: "Come for the beer, stay for the ____."', 1),
  ('Tip your bartender or they''ll ____.', 1),
  ('Raise a glass to ____, you magnificent bastard.', 1),
  ('The bartender cut me off after I ____.', 2),
  ('Last call, and I''m going home with ____.', 2),
  ('The worst thing to find in the bar bathroom: ____.', 2),
  ('I got kicked out of the bar for ____.', 2),
  ('The bathroom stall wall says, "For a good time, call ____."', 2),
  ('I woke up hungover next to ____.', 2),
  ('The secret ingredient in the well vodka is ____.', 2),
  ('Never do shots with ____.', 2),
  ('My drunk text to my ex just said, "____."', 2),
  ('I threw up in ____ and told no one.', 2),
  ('The bar fight started over ____.', 2),
  ('The only thing worse than tequila is ____.', 2),
  ('I''m never drinking again, because ____.', 2),
  ('The hangover cure nobody talks about: ____.', 2),
  ('What the Uber driver will tell a therapist: "____."', 2),
  ('The bartender''s least favorite regular is known for ____.', 2),
  ('Two beers in, I start telling everyone about ____.', 2),
  ('The most cursed thing ever dropped in a beer: ____.', 2),
  ('My dating profile should come with a warning about ____.', 2),
  ('The real reason we broke up: ____.', 2),
  ('The worst pickup line that has ever worked: "____."', 2),
  ('My therapist quit after I mentioned ____.', 2),
  ('What''s that smell? Oh, it''s just ____.', 2),
  ('The nastiest thing I''ve eaten while drunk: ____.', 2),
  ('My browser history is mostly ____.', 2),
  ('My search history at 3 AM: "Is it normal to ____?"', 2),
  ('I got fired for ____.', 2),
  ('The HR complaint just said "____."', 2),
  ('I replied all with ____.', 2),
  ('The worst thing to say with your mic unmuted: "____."', 2),
  ('My boss is definitely into ____.', 2),
  ('The office holiday party ended with ____.', 2),
  ('I quit my job to pursue my passion for ____.', 2),
  ('The worst thing to do in a company bathroom: ____.', 2),
  ('I''d sell my soul for ____.', 2),
  ('The last words of every idiot: "Watch me ____."', 2),
  ('My mugshot was taken after I ____.', 2),
  ('The cop didn''t believe me when I said, "____."', 2),
  ('I was arrested for ____ in a Waffle House.', 2),
  ('My one phone call from jail goes to ____.', 2),
  ('The dumbest reason to go to prison: ____.', 2),
  ('In my defense, ____ looked abandoned.', 2),
  ('My lawyer told me to stop talking about ____.', 2),
  ('I have a warrant out in Florida for ____.', 2),
  ('Florida man arrested for fighting ____.', 2),
  ('The judge sentenced me to ____.', 2),
  ('My drug dealer also sells ____.', 2),
  ('The worst thing to do on edibles: ____.', 2),
  ('I was so high I apologized to ____.', 2),
  ('My shrooms trip introduced me to ____.', 2),
  ('What the hell did I smoke? Probably ____.', 2),
  ('Grandma''s secret stash is full of ____.', 2),
  ('Grandpa''s last words were "____."', 2),
  ('My mother''s biggest disappointment is ____.', 2),
  ('I ruined Christmas by ____.', 2),
  ('The funeral got awkward when ____.', 2),
  ('Please spread my ashes in ____.', 2),
  ('The best man''s speech should not have mentioned ____.', 2),
  ('The bachelor party was banned from ____.', 2),
  ('The bachelorette party lost the bride to ____.', 2),
  ('I object to this wedding because ____.', 2),
  ('Our wedding vows included a clause about ____.', 2),
  ('My ex''s new partner looks like ____.', 2),
  ('The divorce was finalized after the ____ incident.', 2),
  ('My mother-in-law found my ____.', 2),
  ('God''s drunkest creation is ____.', 2),
  ('Jesus turned water into wine, but I turned it into ____.', 2),
  ('The eleventh commandment: Thou shalt not ____.', 2),
  ('I''m going to hell for ____.', 2),
  ('Heaven has an open bar, but hell has ____.', 2),
  ('Satan himself would be disgusted by ____.', 2),
  ('The cult lost me when they started ____.', 2),
  ('The priest stopped my confession at "____."', 2),
  ('My villain origin story: ____.', 2),
  ('My roommate''s worst crime against our kitchen: ____.', 2),
  ('Our house party got shut down because of ____.', 2),
  ('The neighbors called the cops about ____.', 2),
  ('We don''t talk about what happened to the couch. It involved ____.', 2),
  ('What happened in Cancún: ____.', 2),
  ('TSA pulled me aside because of ____.', 2),
  ('Spring break was ruined by ____.', 2),
  ('The worst place for a piercing: ____.', 2),
  ('The gym banned me for ____.', 2),
  ('My hot yoga class ended when someone ____.', 2),
  ('My Tinder date showed up with ____.', 2),
  ('My first-date red flag: they brought ____.', 2),
  ('The worst thing to find on a blind date''s phone: ____.', 2),
  ('I spent my rent money on ____.', 2),
  ('The new drinking game: take a shot every time someone ____.', 2),
  ('I''d rather drink a stranger''s backwash than ____.', 2),
  ('Scientists finally proved that ____ makes you a dumbass.', 2),
  ('I knew I was too drunk when I tried to fuck ____.', 3),
  ('Beer goggles made me think ____ was a ten.', 3),
  ('A cocktail named after my sex life: ____.', 3),
  ('My safe word is ____.', 3),
  ('The worst thing to moan in bed: ____.', 3),
  ('My sex tape would be titled "____."', 3),
  ('The fastest way to kill a boner: ____.', 3),
  ('I faked it because ____.', 3),
  ('The worst thing to hear during a hookup: "____."', 3),
  ('My walk of shame ended at ____.', 3),
  ('The weirdest thing in my nightstand is ____.', 3),
  ('The strangest thing I''ve ever been turned on by: ____.', 3),
  ('Foreplay, according to my ex: ____.', 3),
  ('The worst place to have sex: ____.', 3),
  ('My OnlyFans would just be pictures of ____.', 3),
  ('"That''s not my dick, that''s ____."', 3),
  ('My vibrator died, so I used ____.', 3),
  ('Dirty talk, but make it about ____.', 3),
  ('I ghosted them after they showed me ____.', 3),
  ('The kinkiest thing you can do at a Costco: ____.', 3),
  ('My roommate walked in on me ____.', 3),
  ('The condom company''s new flavor: ____.', 3),
  ('The worst name for a strip club: ____.', 3),
  ('My stripper name would be ____.', 3),
  ('The stripper''s big finale involved ____.', 3),
  ('"I swear it''s never done that before," I said about ____.', 3),
  ('The worst thing to send a nude to: ____.', 3),
  ('The walk-of-shame outfit of the year: ____.', 3),
  ('My body count includes ____.', 3),
  ('The worst thing to whisper in someone''s ear on the dance floor: "____."', 3),
  ('My gynecologist laughed and said, "____."', 3),
  ('My proctologist found ____.', 3),
  ('The doctor said it''s not an STD, it''s ____.', 3),
  ('I got this rash from ____.', 3),
  ('The weirdest thing I''ve ever peed on: ____.', 3),
  ('I shit my pants at ____.', 3),
  ('The fart that ended my relationship happened during ____.', 3),
  ('My ass is best described as ____.', 3),
  ('I''d eat ass for ____.', 3),
  ('The worst thing to find in your pubes: ____.', 3),
  ('My colonoscopy revealed ____.', 3),
  ('The worst thing to clog a toilet with: ____.', 3),
  ('Nothing says "I''ve given up" like shitting in ____.', 3),
  ('I tried anal bleach and now ____.', 3),
  ('My out-of-office message: "Fuck off, I''m ____."', 3),
  ('I snorted ____ and lived.', 3),
  ('My kink is being ignored by ____.', 3),
  ('The friend most likely to fuck a ghost would start by ____.', 3),
  ('The mile-high club kicked me out for ____.', 3),
  ('My hotel room''s black light revealed ____.', 3),
  ('The massage got weird when they brought out ____.', 3),
  ('Netflix and ____.', 3),
  ('The worst use for leftover lube: ____.', 3),
  ('A terrible thing to yell at a strip club: "____!"', 3),
  ('The shittiest superpower: the ability to ____.', 3),
  ('Make ____ sexy again.', 3)
-- Safe to run again after adding prompts or changing levels
on conflict (text) do update set spice = excluded.spice;
