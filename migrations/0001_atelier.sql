CREATE TABLE idees (
    identifiant TEXT PRIMARY KEY,
    titre TEXT NOT NULL,
    detail TEXT NOT NULL DEFAULT '',
    statut TEXT NOT NULL DEFAULT 'a_faire' CHECK (statut IN ('a_faire', 'en_cours', 'fait')),
    responsable TEXT CHECK (responsable IN ('S', 'A') OR responsable IS NULL),
    branche TEXT NOT NULL DEFAULT '',
    visible_joueurs INTEGER NOT NULL DEFAULT 0 CHECK (visible_joueurs IN (0, 1)),
    ordre INTEGER NOT NULL DEFAULT 0,
    date_creation TEXT NOT NULL,
    date_maj TEXT NOT NULL
);
CREATE INDEX idees_par_ordre ON idees(ordre);
CREATE TABLE idees_journal (
    identifiant INTEGER PRIMARY KEY AUTOINCREMENT,
    idee TEXT NOT NULL,
    titre TEXT NOT NULL DEFAULT '',
    auteur TEXT NOT NULL,
    action TEXT NOT NULL,
    detail TEXT NOT NULL DEFAULT '',
    date TEXT NOT NULL
);
CREATE INDEX idees_journal_par_date ON idees_journal(date);
