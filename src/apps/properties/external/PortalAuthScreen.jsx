import { LeftPanel } from "@/components/forms/LoginScreen";

/* Marco de las pantallas de acceso del portal de residentes (entrar, activar
   invitación, recuperar contraseña). Usa el mismo panel y la misma tarjeta que
   el login de OwnTerra para que todo el ecosistema tenga un solo acceso visual.
   La cuenta sigue siendo la de portal (/portal/auth/*), separada de la de staff:
   un residente nunca entra a la administración. */
const TAGLINE = <>Tu comunidad.<br />Tu información.</>;
const DESC = "Consulta tu unidad, estado de cuenta, comunicados, votaciones y paquetes con el acceso que te asignó la administración.";

export default function PortalAuthScreen({ children }) {
  return (
    <div className="lf-screen">
      <LeftPanel tagline={TAGLINE} desc={DESC} />
      <div className="ll-form-side">{children}</div>
    </div>
  );
}

export function PortalAuthFooter() {
  return (
    <div className="lf-footer">
      OwnTerra v1.0 &nbsp;·&nbsp; © 2026
      &nbsp;·&nbsp; <a href="/privacidad">Aviso de Privacidad</a>
      &nbsp;·&nbsp; <a href="/terminos">Términos</a>
    </div>
  );
}
