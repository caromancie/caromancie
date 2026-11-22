// Page des idées de développement : ajout, modification et suppression directement sur le serveur (/api/idees).
(() => {
    const ENDPOINT = "/api/idees";
    const CLE_ONGLET = "idees-onglet";
    const CLE_OUTIL = "idees-outil";

    const liste = document.getElementById("liste");
    const journal = document.getElementById("journal");
    const formulaire = document.getElementById("formulaire-ajout");
    const champNouveau = document.getElementById("nouveau-titre");
    const toast = document.getElementById("toast");

    let idees = [];
    let entrees = [];
    let pseudoConnecte = "";
    let onglet = lireOnglet();
    let filtre = "tous";
    let responsableNouveau = "";
    let responsableInitialise = false;
    let responsableChoisi = false;
    const detailsOuverts = new Set();
    let minuterieToast = null;
    let outil = lireOutil() || "codex";

    function lireOnglet() {
        try { const memorise = localStorage.getItem(CLE_ONGLET); return memorise === "fait" || memorise === "bugs" ? memorise : "prevu"; } catch { return "prevu"; }
    }

    // « claude » ouvre Claude Code dans VS Code ; « codex » copie le prompt (pas de lien VS Code documenté pour Codex).
    // Outil proposé par défaut selon le pseudo de la personne connectée ; son choix dans le menu ▾ (mémorisé) l'emporte.
    const OUTIL_PAR_PSEUDO = {};
    const RESPONSABLE_PAR_PSEUDO = {};
    function lireOutil() {
        try {
            const memorise = localStorage.getItem(CLE_OUTIL);
            return memorise === "codex" || memorise === "claude" ? memorise : null;
        } catch { return null; }
    }

    function el(balise, options = {}, enfants = []) {
        const noeud = document.createElement(balise);
        if (options.classe) noeud.className = options.classe;
        if (options.texte !== undefined) noeud.textContent = options.texte;
        for (const [nom, valeur] of Object.entries(options.attributs || {})) noeud.setAttribute(nom, valeur);
        for (const [evenement, action] of Object.entries(options.evenements || {})) noeud.addEventListener(evenement, action);
        if (options.coche !== undefined) noeud.checked = options.coche;
        noeud.append(...enfants.filter(Boolean));
        // La valeur d'un menu se règle après ses options.
        if (options.valeur !== undefined) noeud.value = options.valeur;
        return noeud;
    }

    function annoncer(texte, enErreur = false) {
        toast.textContent = texte;
        toast.classList.toggle("erreur", enErreur);
        toast.classList.add("visible");
        clearTimeout(minuterieToast);
        minuterieToast = setTimeout(() => toast.classList.remove("visible"), enErreur ? 5000 : 2400);
    }

    async function appeler(methode, chemin, corps) {
        const reponse = await fetch(chemin, {
            method: methode,
            cache: "no-store",
            credentials: "same-origin",
            headers: corps ? { "Content-Type": "application/json" } : {},
            body: corps ? JSON.stringify(corps) : undefined
        });
        let donnees = null;
        try { donnees = await reponse.json(); } catch { /* Réponse sans JSON. */ }
        if (reponse.status === 401) throw new Error("Connexion expirée : recharge la page.");
        if (reponse.status === 403) {
            throw new Error("Accès aux idées réservé aux comptes autorisés.");
        }
        if (!reponse.ok) throw new Error(donnees?.erreur || `Erreur ${reponse.status}`);
        return donnees;
    }

    async function charger() {
        const donnees = await appeler("GET", ENDPOINT);
        document.body.hidden = false;
        idees = donnees.idees;
        entrees = donnees.journal;
        pseudoConnecte = donnees.pseudo || "";
        if (!lireOutil()) outil = OUTIL_PAR_PSEUDO[donnees.pseudo] || "codex";
        if (!responsableInitialise) {
            responsableInitialise = true;
            if (!responsableChoisi) {
                responsableNouveau = RESPONSABLE_PAR_PSEUDO[donnees.pseudo] || "";
                presser(pastillesAjout, pastillesAjout.find(bouton => bouton.dataset.qui === responsableNouveau));
            }
        }
        afficher();
    }

    // Mise à jour immédiate à l'écran, puis enregistrement ; en cas d'échec, on recharge l'état du serveur.
    async function modifier(idee, changements, message) {
        Object.assign(idee, changements);
        afficher();
        try {
            await appeler("PUT", `${ENDPOINT}/${encodeURIComponent(idee.identifiant)}`, changements);
            if (message) annoncer(message);
            await charger();
        } catch (probleme) {
            annoncer(probleme.message, true);
            await charger().catch(() => {});
        }
    }

    async function supprimer(idee) {
        idees = idees.filter(autre => autre !== idee);
        afficher();
        try {
            await appeler("DELETE", `${ENDPOINT}/${encodeURIComponent(idee.identifiant)}`);
            annoncer(`« ${idee.titre} » est retirée de la liste.`);
            await charger();
        } catch (probleme) {
            annoncer(probleme.message, true);
            await charger().catch(() => {});
        }
    }

    // Le prompt rappelle le dépôt et ses consignes à l’agent choisi.
    function promptIdee(idee) {
        const cheminsParPseudo = {
            carole: "/home/carole/Documents/caromancie.be/caromancie",
            arnaud: "/Users/arnaudchretien/Documents/ChatGPT/Caromancie.be"
        };
        const chemin = cheminsParPseudo[pseudoConnecte.trim().toLocaleLowerCase("fr")];
        const depot = chemin ? `dans ${chemin}` : "dans le dépôt Caromancie déjà ouvert dans l’éditeur";
        const lignes = [`Travaille sur le projet Caromancie ${depot}. Lis AGENTS.md et vérifie que tu es dans le bon dépôt. Voici l’idée à étudier et réaliser : ${idee.identifiant} — ${idee.titre}`];
        if (idee.detail) lignes.push(`Précisions : ${idee.detail}`);
        if (idee.branche) lignes.push(`Branche déjà indiquée : ${idee.branche}`);
        lignes.push("Respecte les changements existants, puis indique ce qui a été réalisé et vérifié.");
        return lignes.join("\n");
    }

    // Claude Code : ouvre VS Code avec le prompt pré-rempli (reste à appuyer sur Entrée).
    // Codex : son lien VS Code ouvre bien le panneau mais ignore le prompt (vérifié sur l'extension 26.1111) ;
    // on copie donc le prompt, puis on ouvre Codex : il reste à coller (Cmd+V) et appuyer sur Entrée.
    async function lancerClaude(idee, avec = outil) {
        if (avec === "codex") {
            const copie = await copierPrompt(idee, avec, true);
            window.location.href = "vscode://openai.chatgpt/";
            if (copie) annoncer("VS Code s’ouvre sur Codex : colle le prompt (Cmd+V) et appuie sur Entrée.");
            return;
        }
        window.location.href = `vscode://anthropic.claude-code/open?prompt=${encodeURIComponent(promptIdee(idee))}`;
        annoncer("VS Code s’ouvre : appuie sur Entrée dans Claude Code. Rien ne s’ouvre ? Utilise « Copier le prompt » dans Détails.");
    }

    async function copierPrompt(idee, avec = outil, silencieux = false) {
        try {
            await navigator.clipboard.writeText(promptIdee(idee));
            if (!silencieux) annoncer(avec === "codex" ? "Prompt copié : colle-le dans Codex et appuie sur Entrée." : "Prompt copié : colle-le dans Claude Code.");
            return true;
        } catch {
            annoncer("Copie impossible : autorise le presse-papiers, ou utilise « Copier le prompt » dans Détails.", true);
            return false;
        }
    }

    let menuOuvert = null;
    function fermerMenu() {
        if (menuOuvert) { menuOuvert.remove(); menuOuvert = null; }
    }
    document.addEventListener("click", fermerMenu);
    document.addEventListener("keydown", evenement => { if (evenement.key === "Escape") fermerMenu(); });

    // Bouton principal (outil habituel) + petit ▾ pour choisir l'autre outil ; le choix est mémorisé comme nouvel outil habituel.
    function groupeLancer(libelle, titre, surLancement) {
        const choisir = choix => {
            outil = choix;
            try { localStorage.setItem(CLE_OUTIL, choix); } catch { /* Préférence non mémorisée. */ }
            surLancement(choix);
        };
        const plus = el("button", { classe: "action plus-outil", texte: "▾",
            attributs: { type: "button", "aria-haspopup": "menu", "aria-label": "Choisir l’outil", title: "Choisir Claude Code ou Codex" } });
        const groupe = el("span", { classe: "groupe-lancer" }, [
            el("button", { classe: "action", texte: libelle, attributs: { type: "button", title: titre },
                evenements: { click: () => surLancement(outil) } }),
            plus
        ]);
        plus.addEventListener("click", evenement => {
            evenement.stopPropagation();
            const ouvert = menuOuvert && menuOuvert.parentNode === groupe;
            fermerMenu();
            if (ouvert) return;
            menuOuvert = el("div", { classe: "menu-outil", attributs: { role: "menu" } }, [
                el("button", { classe: outil === "claude" ? "courant" : "", texte: "Ouvrir dans Claude Code", attributs: { type: "button", role: "menuitem" },
                    evenements: { click: () => choisir("claude") } }),
                el("button", { classe: outil === "codex" ? "courant" : "", texte: "Ouvrir dans Codex", attributs: { type: "button", role: "menuitem" },
                    evenements: { click: () => choisir("codex") } })
            ]);
            groupe.append(menuOuvert);
            menuOuvert.querySelector("button").focus();
        });
        return groupe;
    }

    function boutonsStatut(idee) {
        if (idee.statut === "fait") {
            return [el("button", { classe: "action", texte: "↺ Remettre en prévu", attributs: { type: "button" },
                evenements: { click: () => modifier(idee, { statut: "a_faire" }, "Remise dans « Prévu ».") } })];
        }
        const enCours = idee.statut === "en_cours";
        const fait = el("button", { classe: "action principale", texte: "✓ Fait", attributs: { type: "button" },
            evenements: { click: () => modifier(idee, { statut: "fait" }, `Bravo, « ${idee.titre} » est fait !`) } });
        if (enCours) {
            return [
                el("button", { classe: "action active", texte: "En cours",
                    attributs: { type: "button", "aria-pressed": "true", title: "Cliquer pour remettre en simple prévu" },
                    evenements: { click: () => modifier(idee, { statut: "a_faire" }) } }),
                groupeLancer("▶ Relancer", "Rouvrir une session pour cette idée", avec => lancerClaude(idee, avec)),
                fait
            ];
        }
        // Une seule ouverture, au passage à « En cours » ; « Relancer » sert ensuite.
        return [
            groupeLancer("Je m’y mets", "Signaler que tu as commencé et ouvrir une session", avec => { modifier(idee, { statut: "en_cours" }); lancerClaude(idee, avec); }),
            fait
        ];
    }

    function zoneSuppression(idee) {
        const zone = el("div");
        const montrerBouton = () => zone.replaceChildren(el("button", { classe: "supprimer", texte: "Supprimer cette idée",
            attributs: { type: "button" }, evenements: { click: montrerConfirmation } }));
        const montrerConfirmation = () => zone.replaceChildren(el("span", { classe: "confirmation" }, [
            el("span", { texte: "Vraiment la retirer ?" }),
            el("button", { classe: "oui", texte: "Oui, supprimer", attributs: { type: "button" }, evenements: { click: () => supprimer(idee) } }),
            el("button", { classe: "non", texte: "Non", attributs: { type: "button" }, evenements: { click: montrerBouton } })
        ]));
        montrerBouton();
        return zone;
    }

    function carte(idee) {
        const titre = el("input", {
            classe: "titre",
            valeur: idee.titre,
            attributs: { maxlength: "120", "aria-label": "Titre de l’idée", title: "Cliquer pour modifier" },
            evenements: {
                keydown: evenement => {
                    if (evenement.key === "Enter") evenement.target.blur();
                    if (evenement.key === "Escape") { evenement.target.value = idee.titre; evenement.target.blur(); }
                },
                change: evenement => {
                    const texte = evenement.target.value.trim();
                    if (!texte) { evenement.target.value = idee.titre; return; }
                    if (texte !== idee.titre) modifier(idee, { titre: texte }, "Titre modifié.");
                }
            }
        });

        const details = el("details", { classe: "plus", evenements: {
            toggle: evenement => evenement.target.open ? detailsOuverts.add(idee.identifiant) : detailsOuverts.delete(idee.identifiant)
        } }, [
            el("summary", {}, [
                document.createTextNode("Détails"),
                idee.detail ? el("span", { classe: "resume-detail", texte: ` · ${idee.detail.length > 70 ? `${idee.detail.slice(0, 70)}…` : idee.detail}` }) : null
            ]),
            el("div", { classe: "zone-detail" }, [
                el("label", {}, [document.createTextNode("Précisions"), el("textarea", {
                    valeur: idee.detail,
                    attributs: { maxlength: "2000", placeholder: "Une précision, un lien, une contrainte…" },
                    evenements: { change: evenement => modifier(idee, { detail: evenement.target.value.trim() }, "Détail enregistré.") }
                })]),
                el("label", {}, [document.createTextNode("Branche Git"), el("input", {
                    valeur: idee.branche,
                    attributs: { type: "text", maxlength: "80", placeholder: "arnaud/ma-tache" },
                    evenements: { change: evenement => modifier(idee, { branche: evenement.target.value.trim() }, "Branche enregistrée.") }
                })]),
                el("div", { classe: "bas-detail" }, [
                    el("button", { classe: "action", texte: "Copier le prompt", attributs: { type: "button" }, evenements: { click: () => copierPrompt(idee) } }),
                    zoneSuppression(idee)
                ])
            ])
        ]);
        details.open = detailsOuverts.has(idee.identifiant);

        const classes = ["carte", idee.statut === "fait" ? "faite" : "", idee.statut === "en_cours" ? "en-cours" : "", estBug(idee) && idee.statut !== "fait" ? "bug" : ""].filter(Boolean).join(" ");
        return el("article", { classe: classes }, [
            el("div", { classe: "carte-ligne" }, [titre, el("div", { classe: "actions" }, boutonsStatut(idee).filter(Boolean))]),
            details
        ]);
    }

    // Un titre commençant par « [Bug] » apparaît dans l’onglet Bugs.
    function estBug(idee) {
        return /^\[bug\]/i.test(idee.titre);
    }

    function dansOnglet(idee) {
        if (onglet === "bugs") return estBug(idee);
        if (estBug(idee)) return false;
        return onglet === "fait" ? idee.statut === "fait" : idee.statut !== "fait";
    }

    function afficherBilan() {
        const ideesSeules = idees.filter(idee => !estBug(idee));
        const bugsOuverts = idees.filter(idee => estBug(idee) && idee.statut !== "fait").length;
        const faites = ideesSeules.filter(idee => idee.statut === "fait").length;
        const prevues = ideesSeules.length - faites;
        const pourcentage = ideesSeules.length ? Math.round((faites / ideesSeules.length) * 100) : 0;
        document.getElementById("bilan-texte").textContent =
            `✅ ${faites} idée${faites > 1 ? "s" : ""} réalisée${faites > 1 ? "s" : ""} · ${prevues} en réserve`;
        document.getElementById("bilan-barre").style.width = `${pourcentage}%`;
        document.getElementById("compte-prevu").textContent = prevues;
        document.getElementById("compte-fait").textContent = faites;
        document.getElementById("compte-bugs").textContent = bugsOuverts;
    }

    function afficherListe() {
        for (const bouton of document.querySelectorAll("[role='tab']")) {
            const actif = bouton.dataset.onglet === onglet;
            bouton.setAttribute("aria-selected", String(actif));
            if (actif) liste.setAttribute("aria-labelledby", bouton.id);
        }
        const visibles = idees.filter(idee => dansOnglet(idee) && (filtre === "tous" || idee.responsable === filtre));
        // En cours d'abord dans « Prévu », les plus récentes d'abord dans « Fait ».
        if (onglet === "prevu") visibles.sort((a, b) => (b.statut === "en_cours") - (a.statut === "en_cours") || a.ordre - b.ordre);
        else if (onglet === "bugs") visibles.sort((a, b) => (a.statut === "fait") - (b.statut === "fait") || b.date_maj.localeCompare(a.date_maj));
        else visibles.sort((a, b) => b.date_maj.localeCompare(a.date_maj));
        const messageVide = onglet === "bugs" ? "Aucun bug signalé pour l’instant." : onglet === "fait" ? "Rien de terminé ici pour l’instant." : "Plus rien en réserve. Une nouvelle idée ?";
        liste.replaceChildren(...(visibles.length ? visibles.map(carte) : [el("p", { classe: "vide", texte: messageVide })]));
    }

    function afficherJournal() {
        const titres = new Map(idees.map(idee => [idee.identifiant, idee.titre]));
        journal.replaceChildren(...(entrees.length
            ? entrees.map(entree => {
                const date = new Date(entree.date).toLocaleString("fr-BE", { dateStyle: "short", timeStyle: "short" });
                const sujet = titres.get(entree.idee) || entree.titre || "une idée";
                const texte = {
                    ajoute: `${entree.auteur} a ajouté « ${sujet} »`,
                    supprime: `${entree.auteur} a retiré « ${entree.titre || sujet} »`
                }[entree.action] || `${entree.auteur} · « ${sujet} » : ${entree.detail}`;
                return el("li", {}, [el("time", { texte: date }), document.createTextNode(texte)]);
            })
            : [el("li", { texte: "Pas encore d’historique." })]));
    }

    function afficher() {
        afficherBilan();
        afficherListe();
        afficherJournal();
    }

    function presser(groupe, bouton) {
        for (const autre of groupe) autre.setAttribute("aria-pressed", String(autre === bouton));
    }

    const pastillesAjout = [...formulaire.querySelectorAll(".pastille")];
    for (const bouton of pastillesAjout) {
        bouton.addEventListener("click", () => { responsableChoisi = true; responsableNouveau = bouton.dataset.qui; presser(pastillesAjout, bouton); champNouveau.focus(); });
    }

    const pastillesFiltre = [...document.querySelectorAll(".pastille.filtre")];
    for (const bouton of pastillesFiltre) {
        bouton.addEventListener("click", () => { filtre = bouton.dataset.qui; presser(pastillesFiltre, bouton); afficherListe(); });
    }

    for (const bouton of document.querySelectorAll("[role='tab']")) {
        bouton.addEventListener("click", () => {
            onglet = bouton.dataset.onglet;
            try { localStorage.setItem(CLE_ONGLET, onglet); } catch { /* Préférence non mémorisée. */ }
            afficherListe();
        });
    }

    formulaire.addEventListener("submit", async evenement => {
        evenement.preventDefault();
        const titre = champNouveau.value.trim();
        if (!titre) return;
        try {
            await appeler("POST", ENDPOINT, { titre, responsable: responsableNouveau || null });
            champNouveau.value = "";
            if (onglet !== "prevu") { onglet = "prevu"; try { localStorage.setItem(CLE_ONGLET, onglet); } catch { /* Ignoré. */ } }
            await charger();
            annoncer("Idée ajoutée, merci !");
        } catch (probleme) {
            annoncer(probleme.message, true);
        }
    });

    afficherListe();
    charger().catch(probleme => {
        // Afficher uniquement l’erreur si la vérification initiale échoue.
        if (document.body.hidden) {
            const message = document.createElement("p");
            message.textContent = probleme.message;
            const retour = document.createElement("a");
            retour.href = "/";
            retour.textContent = "Retour au site";
            document.body.replaceChildren(message, retour);
            document.body.hidden = false;
            return;
        }
        document.getElementById("bilan-texte").textContent = "Impossible de charger les idées.";
        annoncer(probleme.message, true);
    });
})();
