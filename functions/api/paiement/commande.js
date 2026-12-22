import { ErreurRequete, gerer, lireJson, repondre } from "../../../serveur/commun.js";
import { trouverPrestation } from "../../../serveur/prestations.js";
import { paypalApi } from "./_paypal.js";

export const onRequestPost = gerer(async ({ request, env }) => {
    const demande = await lireJson(request);
    const prestation = trouverPrestation(demande?.prestationId);
    if (!prestation) throw new ErreurRequete("Choisissez une prestation payante valide.", 400);

    const commande = await paypalApi(env, "/v2/checkout/orders", {
        method: "POST",
        body: {
            intent: "CAPTURE",
            purchase_units: [{
                custom_id: demande.prestationId,
                description: prestation.nom,
                amount: { currency_code: "EUR", value: prestation.prix },
            }],
            payment_source: {
                paypal: {
                    experience_context: {
                        shipping_preference: "NO_SHIPPING",
                        user_action: "PAY_NOW",
                    },
                },
            },
        },
    });
    if (!commande.id) throw new ErreurRequete("PayPal n'a pas pu préparer ce paiement. Réessayez.", 502);
    return repondre({ id: commande.id });
});
