-- Feature Drop: the first four posts, so the section is not empty on day
-- one. Run AFTER supabase/migrations/20261217120000_feature_drops.sql.
-- Text only (screenshots can be added from the team area: Edit, then Add
-- screenshots). Inserting these sends no email; Laura and Esther see them
-- as "New" the next time they open the team area.
-- Undo: 2026-12-17-feature-drop-first-posts.rollback.sql

insert into public.feature_drops (id, title, summary, body, area, went_live_on, author_name)
values
(
  'fd000000-0000-4000-8000-000000000001',
  'Our Journey: A Private Journal for Members',
  'Members now have their own journal, Our Journey, on the website and in the app, in place of the old Be Curious chat.',
  $md$## What is new
Our Journey is a private journal for each member. They can write about each other, about themselves or about the course, using gentle prompts, and come back to their entries whenever they like.

- Entries are private to the person who wrote them and are stored encrypted.
- In the app, members can ask NewFuture Reflections to reflect on an entry. This runs on their own iPhone, so nothing they write leaves the phone for it.
- Lessons now have **Take a Closer Look**, an educational guide that answers questions about the lesson itself. Nothing typed into it is saved.

## Worth knowing
Module 1 Part 4 still mentions "Your Journal" and "AI Reflections" in its wording. You can update that lesson in the course editor whenever suits you.$md$,
  'Course',
  '2026-12-07',
  'Louis McKenzie'
),
(
  'fd000000-0000-4000-8000-000000000002',
  'Hint Boxes and Statement Boxes in the Course Editor',
  'Questions in journals, check-ins and worksheets can now have a hint box underneath, and sections can end with a final statement box.',
  $md$## What is new
The boxes from your Module 3 to 7 change list can now be added in the course editor, without any help from us.

- **Hint boxes:** each question in a journal can have its own hint, shown in a soft box underneath. Worksheet Questions Together fields have a hint too.
- **Questions For You title:** journals can have their own heading above the questions.
- **Final statement boxes:** journals, check-ins and paired reflections can end with a statement box. A callout with no title also shows as a statement box.
- **Closing quotes:** put the author on the last line, starting with a dash, and it appears underneath the quote.

## How to use it
1. Open the **Course** tab and choose the lesson.
2. Open the section you want to change. The new boxes sit under each question, labelled in plain English.
3. Press **Save**. The website updates straight away; the app shows the new boxes after its next update.$md$,
  'Course editor',
  '2026-12-16',
  'Louis McKenzie'
),
(
  'fd000000-0000-4000-8000-000000000003',
  'Programme Page Rebuilt on Your Benefits and Key Learning',
  'The Couples Relationship Programme page now uses your Benefits and Key Learning document, word for word, for every module.',
  $md$## What is new
The programme page now tells the story from your own overview: who the programme is designed for, the tools couples learn, what they take away, and an overview of every module from the Introduction to Bringing It All Together.

- Module overviews are your wording, unchanged.
- The old draft answers that were waiting for your input have gone.

If you would like to change any of the wording, send it over and we will update it.$md$,
  'Website',
  '2026-12-16',
  'Louis McKenzie'
),
(
  'fd000000-0000-4000-8000-000000000004',
  'Feature Drop: Everything New, in One Place',
  'A new Feature Drop tab in the team area lists every update to the website, course and app, with screenshots and how to use it.',
  $md$## What is new
Whenever we add or change something, we will post it here, so you always know what is new and can come back to it later.

- **An email when something new is posted**, with a short summary and a link straight to the update.
- **A count on the Feature Drop tab** and a box on the Enquiries page showing what you have not read yet.
- **Screenshots and walkthrough videos** with each update, so you can see exactly where to find things.

## How to use it
1. Open the **Feature Drop** tab in the team area.
2. Updates are grouped by month, newest first. Anything you have not opened yet is marked **New**.
3. Open an update to read it. It stops showing as new once you have read it, and **Mark All as Read** clears the lot.

You can post your own updates too, with **Post an Update**.$md$,
  'Team area',
  '2026-12-17',
  'Louis McKenzie'
)
on conflict (id) do nothing;
