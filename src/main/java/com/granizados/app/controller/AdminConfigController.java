package com.granizados.app.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.granizados.app.model.ConfiguracionNegocio;
import com.granizados.app.repository.ConfiguracionNegocioRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/configuracion")
@CrossOrigin(origins = "*")
public class AdminConfigController {

    private final ConfiguracionNegocioRepository configRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public AdminConfigController(ConfiguracionNegocioRepository configRepository) {
        this.configRepository = configRepository;
    }

    public static String sanitizarHeroCalibracionesJson(String rawJson, ObjectMapper mapper) {
        if (rawJson == null || rawJson.isBlank()) return "{}";
        try {
            Map<String, Object> parsed = mapper.readValue(rawJson, new TypeReference<Map<String, Object>>() {});
            Map<String, Object> limpio = new LinkedHashMap<>();
            for (Map.Entry<String, Object> entry : parsed.entrySet()) {
                String key = entry.getKey();
                if (key != null && !key.startsWith("data:image/") && key.length() <= 500) {
                    limpio.put(key, entry.getValue());
                }
            }
            return mapper.writeValueAsString(limpio);
        } catch (Exception e) {
            return rawJson.length() > 50000 ? "{}" : rawJson;
        }
    }

    @GetMapping
    public ResponseEntity<ConfiguracionNegocio> obtenerConfiguracion() {
        return ResponseEntity.ok(configRepository.findFirstByOrderByIdAsc()
                .orElseGet(ConfiguracionNegocio::new));
    }

    @PutMapping
    public ResponseEntity<?> guardarConfiguracion(@RequestBody ConfiguracionNegocio datos) {
        ConfiguracionNegocio config = configRepository.findFirstByOrderByIdAsc()
                .orElseGet(ConfiguracionNegocio::new);

        config.setNombreNegocio(datos.getNombreNegocio());
        config.setSlogan(datos.getSlogan());
        config.setWhatsappPedidos(datos.getWhatsappPedidos());
        config.setTelefonoContacto(datos.getTelefonoContacto());
        config.setDireccionSede(datos.getDireccionSede());
        config.setHorarioAtencion(datos.getHorarioAtencion());
        config.setAbiertoParaPedidos(datos.isAbiertoParaPedidos());
        config.setCostoEnvioBase(datos.getCostoEnvioBase());
        config.setPedidoMinimo(datos.getPedidoMinimo());
        config.setNumeroNequi(datos.getNumeroNequi());
        config.setNumeroDaviplata(datos.getNumeroDaviplata());
        config.setCuentaBancolombia(datos.getCuentaBancolombia());
        config.setMensajeAlertaSuperior(datos.getMensajeAlertaSuperior());
        config.setInstagramUrl(datos.getInstagramUrl());
        config.setFacebookUrl(datos.getFacebookUrl());
        if (datos.getLatitud() != null) config.setLatitud(datos.getLatitud());
        if (datos.getLongitud() != null) config.setLongitud(datos.getLongitud());
        if (datos.getZoomMapa() != null) config.setZoomMapa(datos.getZoomMapa());
        if (datos.getHistoriaNosotros() != null) config.setHistoriaNosotros(datos.getHistoriaNosotros());
        if (datos.getColorGranizado1() != null) config.setColorGranizado1(datos.getColorGranizado1());
        if (datos.getColorGranizado2() != null) config.setColorGranizado2(datos.getColorGranizado2());
        if (datos.getColorGranizado1Izq() != null) config.setColorGranizado1Izq(datos.getColorGranizado1Izq());
        if (datos.getColorGranizado2Izq() != null) config.setColorGranizado2Izq(datos.getColorGranizado2Izq());
        if (datos.getColorGranizado1Der() != null) config.setColorGranizado1Der(datos.getColorGranizado1Der());
        if (datos.getColorGranizado2Der() != null) config.setColorGranizado2Der(datos.getColorGranizado2Der());
        if (datos.getImagenHeroPrincipal() != null) config.setImagenHeroPrincipal(datos.getImagenHeroPrincipal());
        if (datos.getImagenesHero() != null) config.setImagenesHero(datos.getImagenesHero());
        if (datos.getImagenesHeroMobile() != null) config.setImagenesHeroMobile(datos.getImagenesHeroMobile());
        if (datos.getHeroCalibracionesJson() != null) {
            config.setHeroCalibracionesJson(sanitizarHeroCalibracionesJson(datos.getHeroCalibracionesJson(), objectMapper));
        }
        if (datos.getHeroAjusteFit() != null) config.setHeroAjusteFit(datos.getHeroAjusteFit());
        if (datos.getHeroAjusteZoom() != null) config.setHeroAjusteZoom(datos.getHeroAjusteZoom());
        if (datos.getHeroAjustePosX() != null) config.setHeroAjustePosX(datos.getHeroAjustePosX());
        if (datos.getHeroAjustePosY() != null) config.setHeroAjustePosY(datos.getHeroAjustePosY());
        if (datos.getHeroAjusteFitMobile() != null) config.setHeroAjusteFitMobile(datos.getHeroAjusteFitMobile());
        if (datos.getHeroAjusteZoomMobile() != null) config.setHeroAjusteZoomMobile(datos.getHeroAjusteZoomMobile());
        if (datos.getHeroAjustePosXMobile() != null) config.setHeroAjustePosXMobile(datos.getHeroAjustePosXMobile());
        if (datos.getHeroAjustePosYMobile() != null) config.setHeroAjustePosYMobile(datos.getHeroAjustePosYMobile());
        if (datos.getBadgeHeroExterior1() != null) config.setBadgeHeroExterior1(datos.getBadgeHeroExterior1());
        if (datos.getBadgeHeroExterior2() != null) config.setBadgeHeroExterior2(datos.getBadgeHeroExterior2());
        if (datos.getBadgeHero() != null) config.setBadgeHero(datos.getBadgeHero());
        if (datos.getTituloHeroCard() != null) config.setTituloHeroCard(datos.getTituloHeroCard());
        if (datos.getSubtituloHeroCard() != null) config.setSubtituloHeroCard(datos.getSubtituloHeroCard());

        ConfiguracionNegocio guardado = configRepository.save(config);
        return ResponseEntity.ok(Map.of("exito", true, "configuracion", guardado));
    }
}

