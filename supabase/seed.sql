-- Henry's Art: starting data.
-- Only structure the studio has confirmed (its services and catalogue categories).
-- No artworks, prices, testimonials or lesson details are seeded: admins add those.

insert into public.site_settings (id) values (true) on conflict (id) do nothing;

insert into public.categories (slug, name, description, sort_order) values
  ('painting', 'Painting', 'Original paintings on canvas and board, from portraits to studies of light and texture.', 1),
  ('pencil-drawing', 'Pencil Drawing', 'Detailed graphite and charcoal drawings, including portraits drawn from your photographs.', 2),
  ('sculpture', 'Sculpture', 'Busts, masks and relief work for homes, offices and public spaces.', 3),
  ('prints', 'Prints', 'Quality prints of selected works, so more people can live with Henry''s art.', 4)
on conflict (slug) do nothing;

insert into public.services (slug, name, summary, details, cta_label, cta_href, sort_order) values
  ('painting', 'Painting', 'Original paintings and painted portraits, made to order or chosen from the collection.',
    array['Portraits of people and families from your photographs', 'Original works for homes, offices and gifts', 'Size, medium and framing agreed before work begins'],
    'Commission a painting', '/commission?type=painting', 1),
  ('pencil-drawing', 'Pencil Drawing', 'Detailed pencil portraits drawn from the photos you send.',
    array['Single and group portraits', 'A thoughtful gift for birthdays, weddings and remembrance', 'Send clear, well-lit photos for the best likeness'],
    'Order a pencil portrait', '/commission?type=pencil-drawing', 2),
  ('sculpture', 'Sculpture', 'Busts, masks and relief work for private and public spaces.',
    array['Portrait busts and commemorative pieces', 'Decorative masks and relief panels', 'Pieces for homes, offices, churches and institutions'],
    'Discuss a sculpture', '/commission?type=sculpture', 3),
  ('printing', 'Printing', 'Printing services from the studio. Tell us what you need printed and we will advise.',
    array['Share your file or artwork and the size you need', 'We confirm options, price and timing before printing'],
    'Ask about printing', '/contact?topic=printing', 4),
  ('art-lessons', 'Learning of Art', 'Art lessons at the studio for people who want to learn to draw, paint or sculpt.',
    array['Learn directly from a working artist', 'Register your interest and the studio will contact you with the next class details'],
    'Register for lessons', '/lessons', 5)
on conflict (slug) do nothing;
