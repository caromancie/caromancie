import { gerer, repondre } from "../../../serveur/commun.js";
import { verifierConfiguration } from "./_paypal.js";

export const onRequestGet = gerer(async ({ env }) => {
    verifierConfiguration(env);
    return repondre({ clientId: env.PAYPAL_CLIENT_ID, mode: env.PAYPAL_MODE === "live" ? "live" : "sandbox" });
});
