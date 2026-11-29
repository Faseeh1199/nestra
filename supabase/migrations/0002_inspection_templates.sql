-- Seed category-specific inspection templates. Weights are editable by admins.
with t as (
  insert into inspection_templates (key, name, kind) values
    ('item_general','General item inspection','item'),
    ('item_electrical','Electrical & electronics inspection','electrical'),
    ('accommodation','Accommodation inspection','accommodation'),
    ('cleaning_service','Cleaning service quality audit','cleaning_service')
  returning id, key)
insert into inspection_criteria (template_id, key, label, weight, position)
select t.id, c.key, c.label, c.weight, c.pos from t join (values
  ('item_general','overall_quality','Overall Quality',20,1),
  ('item_general','hygiene','Hygiene & Cleanliness',20,2),
  ('item_general','physical_condition','Physical Condition',15,3),
  ('item_general','functionality','Functionality',15,4),
  ('item_general','safety','Safety',15,5),
  ('item_general','completeness','Completeness',5,6),
  ('item_general','authenticity','Authenticity',5,7),
  ('item_general','value','Value for Money',5,8),
  ('item_electrical','overall_quality','Overall Quality',15,1),
  ('item_electrical','hygiene','Hygiene & Cleanliness',10,2),
  ('item_electrical','physical_condition','Physical Condition',15,3),
  ('item_electrical','functionality','Functionality',20,4),
  ('item_electrical','safety','Electrical Safety',25,5),
  ('item_electrical','completeness','Completeness',5,6),
  ('item_electrical','authenticity','Authenticity',5,7),
  ('item_electrical','value','Value for Money',5,8),
  ('accommodation','hygiene','Hygiene',20,1),
  ('accommodation','room_condition','Room Condition',20,2),
  ('accommodation','facilities','Facilities',15,3),
  ('accommodation','security','Security Arrangements',20,4),
  ('accommodation','maintenance','Maintenance',15,5),
  ('accommodation','accuracy','Accuracy of Listing',10,6),
  ('cleaning_service','cleaning_quality','Cleaning Quality',30,1),
  ('cleaning_service','hygiene','Hygiene',25,2),
  ('cleaning_service','timeliness','Timeliness',15,3),
  ('cleaning_service','professionalism','Professionalism',15,4),
  ('cleaning_service','value','Value for Money',15,5)
) as c(tkey, key, label, weight, pos) on c.tkey = t.key;
