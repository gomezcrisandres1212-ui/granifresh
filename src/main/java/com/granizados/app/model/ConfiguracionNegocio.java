package com.granizados.app.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.util.List;
import java.util.ArrayList;

@Document(collection = "configuracion_negocio")
public class ConfiguracionNegocio {

    @Id
    private String id;
    private String nombreNegocio;
    private String slogan;
    private String whatsappPedidos;
    private String telefonoContacto;
    private String direccionSede;
    private String horarioAtencion; // ej: "Martes a Domingo: 1:00 PM - 11:30 PM"
    private boolean abiertoParaPedidos;
    private double costoEnvioBase;
    private double pedidoMinimo;
    private String numeroNequi;
    private String numeroDaviplata;
    private String cuentaBancolombia;
    private String mensajeAlertaSuperior; // ej: "🧊 ¡ENVÍOS SUB-CERO! Empaque térmico antifusión garantizado."
    private String instagramUrl;
    private String facebookUrl;
    private Double latitud;
    private Double longitud;
    private Integer zoomMapa;
    private String historiaNosotros;
    private String colorGranizado1;
    private String colorGranizado2;
    private String colorGranizado1Izq;
    private String colorGranizado2Izq;
    private String colorGranizado1Der;
    private String colorGranizado2Der;
    private String imagenHeroPrincipal;
    private List<String> imagenesHero = new ArrayList<>();
    private List<String> imagenesHeroMobile = new ArrayList<>();
    private String heroCalibracionesJson;
    private String heroAjusteFit = "cover";
    private Double heroAjusteZoom = 1.0;
    private Integer heroAjustePosX = 50;
    private Integer heroAjustePosY = 50;
    private String heroAjusteFitMobile = "cover";
    private Double heroAjusteZoomMobile = 1.0;
    private Integer heroAjustePosXMobile = 50;
    private Integer heroAjustePosYMobile = 50;
    private String badgeHeroExterior1;
    private String badgeHeroExterior2;
    private String badgeHero;
    private String tituloHeroCard;
    private String subtituloHeroCard;

    public ConfiguracionNegocio() {
        this.nombreNegocio = "GRANIFRESH";
        this.slogan = "FULL SABOR, FULL FRESCURA";
        this.whatsappPedidos = "573013557467";
        this.telefonoContacto = "+57 301 355 7467";
        this.direccionSede = "Cra. 50 #31b, Olaya Herrera";
        this.horarioAtencion = "Lunes a Domingo: 12:00 PM - 11:30 PM";
        this.abiertoParaPedidos = true;
        this.costoEnvioBase = 5000.0;
        this.pedidoMinimo = 15000.0;
        this.numeroNequi = "3013557467";
        this.numeroDaviplata = "3013557467";
        this.cuentaBancolombia = "Ahorros 245-883921-04";
        this.mensajeAlertaSuperior = "🧊 ¡100% Fruta Natural Cosechada! Pura pulpa en textura frappé glacial a domicilio.";
        this.instagramUrl = "https://instagram.com/granifresh";
        this.facebookUrl = "https://facebook.com/granifresh";
        this.latitud = 10.4075;
        this.longitud = -75.5255;
        this.zoomMapa = 16;
        this.historiaNosotros = "En Granifresh transformamos la mejor fruta 100% natural en una experiencia glacial inolvidable. Cero concentrados artificiales, puro sabor y frescura en cada vaso.";
        this.colorGranizado1 = "#E11D48";
        this.colorGranizado2 = "#FF007F";
        this.colorGranizado1Izq = "#10B981";
        this.colorGranizado2Izq = "#00E5FF";
        this.colorGranizado1Der = "#FFB703";
        this.colorGranizado2Der = "#FB8500";
        this.imagenHeroPrincipal = "";
        this.imagenesHero = new ArrayList<>();
        this.badgeHeroExterior1 = "✨ 100% Pulpa de Fruta Real";
        this.badgeHeroExterior2 = "🧊 Textura Frappé -4°C";
        this.badgeHero = "✨ 100% Fruta Natural Cosechada";
        this.tituloHeroCard = "Pura Fruta Natural";
        this.subtituloHeroCard = "Batido artesanal a -4°C con textura frappé glacial";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getNombreNegocio() { return nombreNegocio; }
    public void setNombreNegocio(String nombreNegocio) { this.nombreNegocio = nombreNegocio; }

    public String getSlogan() { return slogan; }
    public void setSlogan(String slogan) { this.slogan = slogan; }

    public String getWhatsappPedidos() { return whatsappPedidos; }
    public void setWhatsappPedidos(String whatsappPedidos) { this.whatsappPedidos = whatsappPedidos; }

    public String getTelefonoContacto() { return telefonoContacto; }
    public void setTelefonoContacto(String telefonoContacto) { this.telefonoContacto = telefonoContacto; }

    public String getDireccionSede() { return direccionSede; }
    public void setDireccionSede(String direccionSede) { this.direccionSede = direccionSede; }

    public String getHorarioAtencion() { return horarioAtencion; }
    public void setHorarioAtencion(String horarioAtencion) { this.horarioAtencion = horarioAtencion; }

    public boolean isAbiertoParaPedidos() { return abiertoParaPedidos; }
    public void setAbiertoParaPedidos(boolean abiertoParaPedidos) { this.abiertoParaPedidos = abiertoParaPedidos; }

    public double getCostoEnvioBase() { return costoEnvioBase; }
    public void setCostoEnvioBase(double costoEnvioBase) { this.costoEnvioBase = costoEnvioBase; }

    public double getPedidoMinimo() { return pedidoMinimo; }
    public void setPedidoMinimo(double pedidoMinimo) { this.pedidoMinimo = pedidoMinimo; }

    public String getNumeroNequi() { return numeroNequi; }
    public void setNumeroNequi(String numeroNequi) { this.numeroNequi = numeroNequi; }

    public String getNumeroDaviplata() { return numeroDaviplata; }
    public void setNumeroDaviplata(String numeroDaviplata) { this.numeroDaviplata = numeroDaviplata; }

    public String getCuentaBancolombia() { return cuentaBancolombia; }
    public void setCuentaBancolombia(String cuentaBancolombia) { this.cuentaBancolombia = cuentaBancolombia; }

    public String getMensajeAlertaSuperior() { return mensajeAlertaSuperior; }
    public void setMensajeAlertaSuperior(String mensajeAlertaSuperior) { this.mensajeAlertaSuperior = mensajeAlertaSuperior; }

    public String getInstagramUrl() { return instagramUrl; }
    public void setInstagramUrl(String instagramUrl) { this.instagramUrl = instagramUrl; }

    public String getFacebookUrl() { return facebookUrl; }
    public void setFacebookUrl(String facebookUrl) { this.facebookUrl = facebookUrl; }

    public Double getLatitud() { return latitud; }
    public void setLatitud(Double latitud) { this.latitud = latitud; }

    public Double getLongitud() { return longitud; }
    public void setLongitud(Double longitud) { this.longitud = longitud; }

    public Integer getZoomMapa() { return zoomMapa; }
    public void setZoomMapa(Integer zoomMapa) { this.zoomMapa = zoomMapa; }

    public String getHistoriaNosotros() { return historiaNosotros; }
    public void setHistoriaNosotros(String historiaNosotros) { this.historiaNosotros = historiaNosotros; }

    public String getColorGranizado1() { return colorGranizado1; }
    public void setColorGranizado1(String colorGranizado1) { this.colorGranizado1 = colorGranizado1; }

    public String getColorGranizado2() { return colorGranizado2; }
    public void setColorGranizado2(String colorGranizado2) { this.colorGranizado2 = colorGranizado2; }

    public String getColorGranizado1Izq() { return colorGranizado1Izq; }
    public void setColorGranizado1Izq(String colorGranizado1Izq) { this.colorGranizado1Izq = colorGranizado1Izq; }

    public String getColorGranizado2Izq() { return colorGranizado2Izq; }
    public void setColorGranizado2Izq(String colorGranizado2Izq) { this.colorGranizado2Izq = colorGranizado2Izq; }

    public String getColorGranizado1Der() { return colorGranizado1Der; }
    public void setColorGranizado1Der(String colorGranizado1Der) { this.colorGranizado1Der = colorGranizado1Der; }

    public String getColorGranizado2Der() { return colorGranizado2Der; }
    public void setColorGranizado2Der(String colorGranizado2Der) { this.colorGranizado2Der = colorGranizado2Der; }

    public String getImagenHeroPrincipal() { return imagenHeroPrincipal; }
    public void setImagenHeroPrincipal(String imagenHeroPrincipal) { this.imagenHeroPrincipal = imagenHeroPrincipal; }

    public String getBadgeHero() { return badgeHero; }
    public void setBadgeHero(String badgeHero) { this.badgeHero = badgeHero; }

    public String getTituloHeroCard() { return tituloHeroCard; }
    public void setTituloHeroCard(String tituloHeroCard) { this.tituloHeroCard = tituloHeroCard; }

    public String getSubtituloHeroCard() { return subtituloHeroCard; }
    public void setSubtituloHeroCard(String subtituloHeroCard) { this.subtituloHeroCard = subtituloHeroCard; }

    public List<String> getImagenesHero() { return imagenesHero; }
    public void setImagenesHero(List<String> imagenesHero) { this.imagenesHero = imagenesHero; }

    public String getBadgeHeroExterior1() { return badgeHeroExterior1; }
    public void setBadgeHeroExterior1(String badgeHeroExterior1) { this.badgeHeroExterior1 = badgeHeroExterior1; }

    public String getBadgeHeroExterior2() { return badgeHeroExterior2; }
    public void setBadgeHeroExterior2(String badgeHeroExterior2) { this.badgeHeroExterior2 = badgeHeroExterior2; }

    public String getHeroAjusteFit() { return heroAjusteFit; }
    public void setHeroAjusteFit(String heroAjusteFit) { this.heroAjusteFit = heroAjusteFit; }

    public Double getHeroAjusteZoom() { return heroAjusteZoom; }
    public void setHeroAjusteZoom(Double heroAjusteZoom) { this.heroAjusteZoom = heroAjusteZoom; }

    public Integer getHeroAjustePosX() { return heroAjustePosX; }
    public void setHeroAjustePosX(Integer heroAjustePosX) { this.heroAjustePosX = heroAjustePosX; }

    public Integer getHeroAjustePosY() { return heroAjustePosY; }
    public void setHeroAjustePosY(Integer heroAjustePosY) { this.heroAjustePosY = heroAjustePosY; }

    public String getHeroAjusteFitMobile() { return heroAjusteFitMobile; }
    public void setHeroAjusteFitMobile(String heroAjusteFitMobile) { this.heroAjusteFitMobile = heroAjusteFitMobile; }

    public Double getHeroAjusteZoomMobile() { return heroAjusteZoomMobile; }
    public void setHeroAjusteZoomMobile(Double heroAjusteZoomMobile) { this.heroAjusteZoomMobile = heroAjusteZoomMobile; }

    public Integer getHeroAjustePosXMobile() { return heroAjustePosXMobile; }
    public void setHeroAjustePosXMobile(Integer heroAjustePosXMobile) { this.heroAjustePosXMobile = heroAjustePosXMobile; }

    public Integer getHeroAjustePosYMobile() { return heroAjustePosYMobile; }
    public void setHeroAjustePosYMobile(Integer heroAjustePosYMobile) { this.heroAjustePosYMobile = heroAjustePosYMobile; }

    public List<String> getImagenesHeroMobile() { return imagenesHeroMobile; }
    public void setImagenesHeroMobile(List<String> imagenesHeroMobile) { this.imagenesHeroMobile = imagenesHeroMobile; }

    public String getHeroCalibracionesJson() { return heroCalibracionesJson; }
    public void setHeroCalibracionesJson(String heroCalibracionesJson) { this.heroCalibracionesJson = heroCalibracionesJson; }
}

