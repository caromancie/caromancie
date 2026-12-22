export const prestations = {
    "pendule-1": { nom: "1 question au pendule", prix: "3.00" },
    "pendule-3": { nom: "3 questions au pendule", prix: "7.00" },
    "pendule-5": { nom: "5 questions au pendule", prix: "10.00" },
    "message-carte": { nom: "Message du moment – 1 carte", prix: "5.00" },
    "guidance-semaine": { nom: "Votre guidance de la semaine", prix: "10.00" },
    "tirage-3-cartes": { nom: "Tirage 3 cartes – Situation, éclairage, conseil", prix: "10.00" },
    "coeur-relations": { nom: "Cœur & relations", prix: "15.00" },
    "travail-projets": { nom: "Travail & projets", prix: "15.00" },
    "chemin-personnel": { nom: "Chemin personnel", prix: "15.00" },
    "situation-personnelle": { nom: "Ma situation personnelle", prix: "15.00" },
    "choix-voies": { nom: "Choix entre deux voies", prix: "15.00" },
    "interpretation-reve": { nom: "Interprétation d'un rêve", prix: "15.00" },
    "mission-vie": { nom: "Mission de vie & chemin d’âme", prix: "25.00" },
    "blocages-evolution": { nom: "Blocages & évolution personnelle", prix: "25.00" },
    "vies-anterieures": { nom: "Vies antérieures & mémoires symboliques", prix: "25.00" },
    "guidance-mois": { nom: "Pack Guidance du mois", prix: "25.00" },
    "tirage-annee": { nom: "Tirage de l'année à venir", prix: "55.00" },
};

export const trouverPrestation = (id) => typeof id === "string" && Object.hasOwn(prestations, id)
    ? prestations[id]
    : null;
