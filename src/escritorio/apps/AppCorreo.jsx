import emailjs from "emailjs-com";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";
import Senalando from "/assets/img/mila-senalando.webp";
import { useTema } from "../../components/TemaContexto";
import { enlaceWhatsapp, PERFIL_GITHUB, PERFIL_LINKEDIN } from "../../data/contacto";
import { IconoEnviar } from "../Iconos";

const SERVICE_ID = "service_60ixqcb";
const TEMPLATE_ID = "template_6u5l0nn";
const PUBLIC_KEY = "n6GePiP2Xhr2Lr_X3";
const RECAPTCHA_SITE_KEY = "6LftPqktAAAAANBsXUF1m4AytGsQS2eGdbFWGKuA";
const VALORES_INICIALES = { name: "", user_email: "", message: "" };

function redes(mensajeWhatsapp) {
  return [
    { nombre: "LinkedIn", clase: "icon-linkedin", href: PERFIL_LINKEDIN },
    { nombre: "GitHub", clase: "icon-github", href: PERFIL_GITHUB },
    { nombre: "WhatsApp", clase: "icon-whatsapp", href: enlaceWhatsapp(mensajeWhatsapp) },
  ];
}

function AppCorreo() {
  const [t] = useTranslation("global");
  const { tema } = useTema();
  const temaCaptcha = useRef(tema === "dark" ? "dark" : "light");
  const [valores, setValores] = useState(VALORES_INICIALES);
  const [tocados, setTocados] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [captchaResuelto, setCaptchaResuelto] = useState(false);
  const captchaRef = useRef(null);
  const widgetId = useRef(null);

  const validar = useCallback(
    (campo, valor) => {
      const limpio = valor.trim();
      if (campo === "name") {
        if (!limpio) return t("contact-page.name-required");
        if (limpio.length < 2) return t("contact-page.name-short");
        return "";
      }
      if (campo === "user_email") {
        if (!limpio) return t("contact-page.email-required");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpio)) return t("contact-page.email-invalid");
        return "";
      }
      if (!limpio) return t("contact-page.message-required");
      if (limpio.length < 10) return t("contact-page.message-short");
      return "";
    },
    [t]
  );

  const errores = {
    name: validar("name", valores.name),
    user_email: validar("user_email", valores.user_email),
    message: validar("message", valores.message),
  };
  const formularioValido = !errores.name && !errores.user_email && !errores.message;
  const errorVisible = (campo) => (tocados[campo] ? errores[campo] : "");

  const alCambiar = (evento) => {
    const { name, value } = evento.target;
    setValores((previos) => ({ ...previos, [name]: value }));
    setTocados((previos) => ({ ...previos, [name]: true }));
  };

  const alSalir = (evento) => {
    const { name } = evento.target;
    setTocados((previos) => ({ ...previos, [name]: true }));
  };

  useEffect(() => {
    let cancelado = false;
    const dibujar = () => {
      if (cancelado) return;
      if (!window.grecaptcha?.render) {
        window.setTimeout(dibujar, 200);
        return;
      }
      if (widgetId.current !== null || !captchaRef.current) return;
      if (captchaRef.current.childElementCount > 0) return;
      widgetId.current = window.grecaptcha.render(captchaRef.current, {
        sitekey: RECAPTCHA_SITE_KEY,
        theme: temaCaptcha.current,
        callback: () => setCaptchaResuelto(true),
        "expired-callback": () => setCaptchaResuelto(false),
        "error-callback": () => setCaptchaResuelto(false),
      });
    };
    dibujar();
    return () => {
      cancelado = true;
    };
  }, []);

  const reiniciarCaptcha = () => {
    setCaptchaResuelto(false);
    if (window.grecaptcha && widgetId.current !== null) {
      window.grecaptcha.reset(widgetId.current);
    }
  };

  const avisar = (icon, title) =>
    Swal.fire({
      position: "top-end",
      icon,
      title,
      showConfirmButton: false,
      timer: icon === "success" ? 3000 : 6000,
      timerProgressBar: true,
      toast: true,
      allowOutsideClick: true,
    });

  const enviar = async (evento) => {
    evento.preventDefault();
    setTocados({ name: true, user_email: true, message: true });
    if (!formularioValido || !captchaResuelto || enviando) return;
    setEnviando(true);
    try {
      await emailjs.sendForm(SERVICE_ID, TEMPLATE_ID, evento.target, PUBLIC_KEY);
      setValores(VALORES_INICIALES);
      setTocados({});
      reiniciarCaptcha();
      avisar("success", t("contact-page.success"));
    } catch (error) {
      const estado = error?.status;
      const detalle = error?.text || error?.message || "sin detalle";
      let mensaje = t("contact-page.error-generic");
      if (estado === 426 || estado === 429) mensaje = t("contact-page.error-quota");
      if (/captcha/i.test(detalle)) mensaje = t("contact-page.error-captcha");
      reiniciarCaptcha();
      avisar("error", `${mensaje} (${estado ?? "sin codigo"}: ${detalle})`);
    } finally {
      setEnviando(false);
    }
  };

  const bloqueado = !formularioValido || !captchaResuelto || enviando;

  return (
    <div className="correo">
      <form className="correo-redactar" onSubmit={enviar} autoComplete="off" noValidate>
        <div className="correo-herramientas">
          <strong>{t("escritorio.mensaje-nuevo")}</strong>
          <button
            type="submit"
            className="correo-enviar"
            disabled={bloqueado}
            aria-label={t("contact-page.btn-send")}
            title={captchaResuelto ? t("contact-page.btn-send") : t("contact-page.captcha")}
          >
            <IconoEnviar tamano={17} />
          </button>
        </div>
        <div className="correo-campo correo-para">
          <span>{t("escritorio.correo-para")}</span>
          <strong>Milagros Marquina</strong>
        </div>
        <label className="correo-campo">
          <span>{t("escritorio.correo-de")}</span>
          <input
            name="name"
            type="text"
            maxLength="40"
            value={valores.name}
            onChange={alCambiar}
            onBlur={alSalir}
            placeholder={t("contact-page.name")}
            aria-invalid={Boolean(errorVisible("name"))}
          />
        </label>
        <p className="mensaje-error" role="alert">
          {errorVisible("name")}
        </p>
        <label className="correo-campo">
          <span>{t("escritorio.correo-respuesta")}</span>
          <input
            name="user_email"
            type="email"
            maxLength="100"
            value={valores.user_email}
            onChange={alCambiar}
            onBlur={alSalir}
            placeholder={t("contact-page.email")}
            aria-invalid={Boolean(errorVisible("user_email"))}
          />
        </label>
        <p className="mensaje-error" role="alert">
          {errorVisible("user_email")}
        </p>
        <textarea
          name="message"
          rows="7"
          className="correo-cuerpo"
          value={valores.message}
          onChange={alCambiar}
          onBlur={alSalir}
          placeholder={t("contact-page.message")}
          aria-invalid={Boolean(errorVisible("message"))}
        ></textarea>
        <p className="mensaje-error" role="alert">
          {errorVisible("message")}
        </p>
        <div className="correo-pie">
          <div className="captcha" ref={captchaRef}></div>
          <button
            type="submit"
            className="boton-mac boton-principal"
            disabled={bloqueado}
            title={captchaResuelto ? undefined : t("contact-page.captcha")}
          >
            {enviando ? t("contact-page.sending") : t("contact-page.btn-send")}
          </button>
        </div>
      </form>
      <aside className="correo-lateral">
        <img src={Senalando} alt={t("escritorio.alt-senalando")} className="correo-figura" />
        <h2>{t("contact-page.heading")}</h2>
        <p>{t("contact-page.subtitle")}</p>
        <div className="correo-redes">
          {redes(t("escritorio.whatsapp-mensaje")).map(({ nombre, clase, href }) => (
            <a
              key={nombre}
              className={`icono-red ${clase}`}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={nombre}
            >
              <span className="sr-only">{nombre}</span>
            </a>
          ))}
        </div>
      </aside>
    </div>
  );
}

export default AppCorreo;
