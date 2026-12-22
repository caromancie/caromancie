import { ErreurRequete } from "../../../serveur/commun.js";

export function paypalBase(env) {
    return env.PAYPAL_MODE === "live"
        ? "https://api-m.paypal.com"
        : "https://api-m.sandbox.paypal.com";
}

export function verifierConfiguration(env) {
    if (!env.PAYPAL_CLIENT_ID || !env.PAYPAL_CLIENT_SECRET) {
        throw new ErreurRequete("Le paiement PayPal n'est pas encore configuré.", 503);
    }
    if (!["sandbox", "live"].includes(env.PAYPAL_MODE)) {
        throw new ErreurRequete("La configuration PayPal est invalide.", 503);
    }
}

export async function paypalApi(env, chemin, { method = "GET", body } = {}) {
    verifierConfiguration(env);
    const identifiants = btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`);
    const tokenResponse = await fetch(`${paypalBase(env)}/v1/oauth2/token`, {
        method: "POST",
        headers: {
            Authorization: `Basic ${identifiants}`,
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "grant_type=client_credentials",
    });
    if (!tokenResponse.ok) throw new ErreurRequete("PayPal ne peut pas vérifier le paiement pour le moment.", 502);
    const { access_token: token } = await tokenResponse.json();
    if (!token) throw new ErreurRequete("PayPal ne peut pas vérifier le paiement pour le moment.", 502);

    const response = await fetch(`${paypalBase(env)}${chemin}`, {
        method,
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Prefer: "return=representation",
            ...(method === "POST" ? { "PayPal-Request-Id": crypto.randomUUID() } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new ErreurRequete("PayPal n'a pas confirmé le règlement. Vous pouvez réessayer.", 402);
    return response.json();
}
