-- Rent-regulated jurisdictions (3-digit prefixes unless 5 digits).
-- Mirrors lib/rent-regulated.ts — keep both in sync.
insert into rent_regulated_zips (zip, jurisdiction, note) values
  ('100', 'New York City, NY', 'Rent stabilization may apply (Manhattan prefix)'),
  ('101', 'New York City, NY', 'Rent stabilization may apply'),
  ('102', 'New York City, NY', 'Rent stabilization may apply'),
  ('103', 'New York City, NY', 'Rent stabilization may apply (Staten Island prefix)'),
  ('104', 'New York City, NY', 'Rent stabilization may apply (Bronx prefix)'),
  ('112', 'New York City, NY', 'Rent stabilization may apply (Brooklyn prefix)'),
  ('113', 'New York City, NY', 'Rent stabilization may apply (Queens prefix)'),
  ('114', 'New York City, NY', 'Rent stabilization may apply (Queens prefix)'),
  ('116', 'New York City, NY', 'Rent stabilization may apply (Queens prefix)'),
  ('941', 'San Francisco, CA', 'SF Rent Ordinance may apply; CA statewide cap (AB 1482) may also apply'),
  ('900', 'Los Angeles, CA', 'LA RSO may apply; CA statewide cap (AB 1482) may also apply'),
  ('901', 'Los Angeles area, CA', 'Local RSO may apply; CA statewide cap may also apply'),
  ('902', 'Los Angeles area, CA', 'Local RSO may apply; CA statewide cap may also apply'),
  ('913', 'Los Angeles (Valley), CA', 'LA RSO may apply in City of LA portions'),
  ('914', 'Los Angeles (Valley), CA', 'LA RSO may apply in City of LA portions'),
  ('972', 'Portland, OR', 'Oregon statewide rent cap (SB 608) applies'),
  ('973', 'Oregon', 'Oregon statewide rent cap (SB 608) applies'),
  ('551', 'St. Paul, MN', 'St. Paul rent stabilization ordinance may apply'),
  ('200', 'Washington, DC', 'DC rent control may apply to pre-1976 buildings')
on conflict (zip) do nothing;
