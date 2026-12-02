import { useState } from "react";
import { useNavigate } from "react-router-dom";
import WorkflowForm from "@/components/forms/WorkflowForm";
import propertiesPortalService from "@/services/propertiesPortalService";
import { parseApiError, validationMessage } from "@/errors/parseApiError";
import PortalAuthScreen, { PortalAuthFooter } from "./PortalAuthScreen";

export default function PortalRecovery({ reset = false }) {
  const navigate = useNavigate();
  const [token] = useState(() => new URLSearchParams(window.location.search).get("token") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async event => {
    event.preventDefault(); setError("");
    if (reset && password !== confirmation) { setError("Las contraseñas no coinciden."); return; }
    setBusy(true);
    try {
      if (reset) {
        await propertiesPortalService.resetPassword({ token, new_password: password });
        propertiesPortalService.logout();
        setPassword(""); setConfirmation("");
      } else await propertiesPortalService.forgotPassword(email.trim());
      setDone(true);
    } catch (requestError) { setError(validationMessage(requestError) || parseApiError(requestError).message); }
    finally { setBusy(false); }
  };
  return <PortalAuthScreen>
    {done ? <div className="lf-wrap" role="status" style={{ textAlign: "center" }}>
      <div className="lf-title">{reset ? "Contraseña actualizada" : "Revisa tu correo"}</div>
      <div className="lf-sub">{reset ? "Contraseña actualizada. Inicia sesión con tu nueva contraseña." : "Si el correo tiene una cuenta activa, recibirás instrucciones de recuperación. Revisa también la carpeta de spam."}</div>
      <button type="button" className="lf-btn" onClick={()=>navigate("/portal/acceso")}>← Volver al acceso</button>
    </div> : <WorkflowForm busy={busy} onSubmit={submit} className="lf-wrap">
      <button type="button" style={{ background: "none", border: "none", cursor: "pointer", color: "#83867C", fontSize: ".82rem", padding: 0, marginBottom: 12, alignSelf: "flex-start" }} onClick={()=>navigate("/portal/acceso")}>← Volver al acceso</button>
      <div className="lf-title">{reset ? "Define una nueva contraseña" : "Recuperar contraseña"}</div>
      <div className="lf-sub">Usa el correo de tu cuenta de propietario, residente o inquilino.</div>
      {reset && !token ? <p role="alert" className="lf-error">Falta el enlace de recuperación. Solicita uno nuevo desde Recuperar contraseña.</p> : <>
        {reset ? <>
          <div className="lf-field"><label className="lf-label" htmlFor="portal-reset-password">Nueva contraseña</label>
            <input id="portal-reset-password" className="lf-input" required type="password" autoComplete="new-password" value={password} onChange={event=>setPassword(event.target.value)}/></div>
          <div className="lf-field"><label className="lf-label" htmlFor="portal-reset-confirmation">Confirmar contraseña</label>
            <input id="portal-reset-confirmation" className="lf-input" required type="password" autoComplete="new-password" value={confirmation} onChange={event=>setConfirmation(event.target.value)}/></div>
        </> : <div className="lf-field"><label className="lf-label" htmlFor="portal-recovery-email">Correo de tu cuenta</label>
          <input id="portal-recovery-email" className="lf-input" required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)}/></div>}
        {error ? <p role="alert" className="lf-error">{error}</p> : null}
        <button type="submit" className={`lf-btn${busy ? " loading" : ""}`} disabled={busy}>{busy ? "Enviando…" : reset ? "Guardar contraseña" : "Enviar instrucciones"}</button>
      </>}
      {reset ? <div className="lf-field-hint" style={{ textAlign: "center", marginTop: 16 }}><button type="button" className="lf-link-btn" onClick={()=>navigate("/portal/recuperar")}>Solicitar otro enlace</button></div> : null}
      <PortalAuthFooter/>
    </WorkflowForm>}
  </PortalAuthScreen>;
}
