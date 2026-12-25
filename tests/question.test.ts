import { describe, expect, it } from "vitest";
import { questionSite } from "@/lib/emails/modeles";
import { lireQuestion } from "@/lib/site/question";

const bonne = { prenom: "Karim", telephone: "06 12 34 56 78", email: "karim@exemple.fr", question: "Ça marche\nsur tablette ?", site: "", duree: 9000 };

describe("formulaire « Une question ? »", () => {
  it("accepte une demande complète, avec ou sans question", () => {
    expect(lireQuestion(bonne)).toEqual({ question: { prenom: "Karim", telephone: "06 12 34 56 78", email: "karim@exemple.fr", question: "Ça marche\nsur tablette ?" } });
    expect(lireQuestion({ ...bonne, question: undefined })).toMatchObject({ question: { question: "" } });
  });
  it("repère les robots : champ piège rempli, envoi trop rapide ou sans durée", () => {
    for (const c of [{ ...bonne, site: "http://x" }, { ...bonne, duree: 300 }, { ...bonne, duree: undefined }]) expect(lireQuestion(c)).toEqual({ robot: true });
  });
  it("dit quel champ corriger", () => {
    expect(lireQuestion({ ...bonne, prenom: "  " })).toEqual({ erreur: "PRENOM" });
    expect(lireQuestion({ ...bonne, telephone: "0612" })).toEqual({ erreur: "TELEPHONE" });
    expect(lireQuestion({ ...bonne, email: "karim@exemple" })).toEqual({ erreur: "EMAIL" });
    expect(lireQuestion({ ...bonne, email: "a@b.fr, c@d.fr" })).toEqual({ erreur: "EMAIL" });
  });
  it("neutralise le HTML et les retours à la ligne dans l'objet de l'e-mail", () => {
    const lu = lireQuestion({ ...bonne, prenom: "Karim\nBcc: x", question: "<script>1</script>" });
    if (!("question" in lu)) throw new Error("refusée");
    const e = questionSite(lu.question);
    expect(e.sujet).not.toContain("\n");
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("karim@exemple.fr");
  });
});
