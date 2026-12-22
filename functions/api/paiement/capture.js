import { ErreurRequete, gerer, lireJson, repondre } from "../../../serveur/commun.js";
import { trouverPrestation } from "../../../serveur/prestations.js";
import { paypalApi } from "./_paypal.js";

const texte = (valeur, max) => typeof valeur === "string" ? valeur.trim().slice(0, max) : "";

function validerFormulaire(formulaire, prestation) {
    const demande = formulaire && typeof formulaire === "object" ? formulaire : {};
    const prix = `${Number(prestation.prix)} €`;
    const serviceAttendu = `${prestation.nom} — ${prix}`;
    const donnees = {
        "Prénom": texte(demande["Prénom"], 100),
        "Nom": texte(demande["Nom"], 100),
        email: texte(demande.email, 254).toLowerCase(),
        "Date de naissance": texte(demande["Date de naissance"], 10),
        "Votre question ou votre demande": texte(demande["Votre question ou votre demande"], 5000),
    };
    if (texte(demande["Objet de la demande"], 200) !== serviceAttendu) {
        throw new ErreurRequete("La prestation sélectionnée a changé. Vérifiez votre demande avant de payer.", 400);
    }
    if (!donnees["Prénom"] || !donnees["Nom"] || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(donnees.email)
        || !/^\d{4}-\d{2}-\d{2}$/.test(donnees["Date de naissance"])
        || donnees["Votre question ou votre demande"].length < 10) {
        throw new ErreurRequete("Complétez les champs obligatoires du formulaire avant de régler la prestation.", 400);
    }
    return donnees;
}

function prixValide(commande, prestationId, prestation) {
    const unite = commande?.purchase_units?.[0];
    return commande?.status === "APPROVED"
        && unite?.custom_id === prestationId
        && unite?.amount?.currency_code === "EUR"
        && Number(unite?.amount?.value) === Number(prestation.prix);
}

export const onRequestPost = gerer(async ({ request, env }) => {
    const demande = await lireJson(request);
    const prestation = trouverPrestation(demande?.prestationId);
    const orderId = texte(demande?.orderId, 40);
    if (!prestation || !/^[A-Z0-9-]{10,40}$/.test(orderId)) {
        throw new ErreurRequete("Commande PayPal invalide. Réessayez le paiement.", 400);
    }
    const champs = validerFormulaire(demande?.formulaire, prestation);

    const commande = await paypalApi(env, `/v2/checkout/orders/${encodeURIComponent(orderId)}`);
    if (!prixValide(commande, demande.prestationId, prestation)) {
        throw new ErreurRequete("PayPal n'a pas confirmé cette prestation au bon montant.", 402);
    }

    const capture = await paypalApi(env, `/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
        method: "POST",
        body: {},
    });
    const reglement = capture?.purchase_units?.[0]?.payments?.captures?.[0];
    if (capture?.status !== "COMPLETED" || reglement?.status !== "COMPLETED"
        || reglement?.amount?.currency_code !== "EUR"
        || Number(reglement?.amount?.value) !== Number(prestation.prix)) {
        throw new ErreurRequete("PayPal n'a pas confirmé la réception du montant attendu. Le message n'a pas été envoyé.", 402);
    }

    const message = {
        _subject: `Prestation réglée sur Caromancie — ${prestation.nom}`,
        _template: "table",
        "Objet de la demande": `${prestation.nom} — ${Number(prestation.prix)} €`,
        ...champs,
        "Référence du paiement PayPal": reglement.id,
    };
    let resultat;
    try {
        const envoi = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent("caromancie.aide@gmail.com")}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(message),
        });
        resultat = envoi.ok ? await envoi.json() : null;
    } catch {
        resultat = null;
    }
    if (resultat?.success !== "true" && resultat?.success !== true) {
        return repondre({
            paiementConfirme: true,
            messageEnvoye: false,
            erreur: "Le paiement PayPal est confirmé, mais l'envoi du message a échoué. Contactez Caromancie pour transmettre votre demande.",
        }, 502);
    }
    return repondre({ paiementConfirme: true, messageEnvoye: true });
});
