-- Site Updates Release Note: Phone Desk Scripts, Custom Scripts & Notes, Guided Tour & Auto-Refresh
insert into public.site_updates (
  title,
  summary,
  category,
  version_tag,
  is_pinned,
  published_by,
  created_at
)
select
  'Custom Scripts & Notes, Phone Scripts Tab & Live Auto-Refresh',
  'Phone Desk now includes a read-only Scripts tab (Latency, Customer Complaint, ACH Revoke, and States We Do Not Lend with state abbreviations) plus a new Custom Scripts & Notes tab where you can write, pin, reorder, export/import, and customize layouts (Cards Grid, Compact List, Split Studio, Category Columns) and card styles. The Phone Desk Guided Tour now also walks through Style/Color Themes, Avatar customization, and Updates, and active tabs auto-refresh when a new deployment goes live.',
  'feature',
  'v2.4',
  true,
  (select id from public.profiles where role = 'admin' limit 1),
  now()
where not exists (
  select 1 from public.site_updates
  where title = 'Custom Scripts & Notes, Phone Scripts Tab & Live Auto-Refresh'
);
