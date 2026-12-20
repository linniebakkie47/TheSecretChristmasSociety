CREATE TABLE society_game (
  id integer PRIMARY KEY CHECK (id = 1),
  game jsonb NOT NULL
);
INSERT INTO society_game VALUES (1,'{}');
