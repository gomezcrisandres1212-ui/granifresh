package com.granizados.app.controller;

import com.granizados.app.model.*;
import com.granizados.app.repository.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/public", "/api"})
@CrossOrigin(origins = "*")
public class PublicCatalogoController {

    private final GranizadoRepository granizadoRepository;
    private final CategoriaRepository categoriaRepository;
    private final ToppingRepository toppingRepository;
    private final BannerRepository bannerRepository;
    private final ConfiguracionNegocioRepository configuracionNegocioRepository;
    private final ServicioRepository servicioRepository;

    public PublicCatalogoController(GranizadoRepository granizadoRepository,
                                    CategoriaRepository categoriaRepository,
                                    ToppingRepository toppingRepository,
                                    BannerRepository bannerRepository,
                                    ConfiguracionNegocioRepository configuracionNegocioRepository,
                                    ServicioRepository servicioRepository) {
        this.granizadoRepository = granizadoRepository;
        this.categoriaRepository = categoriaRepository;
        this.toppingRepository = toppingRepository;
        this.bannerRepository = bannerRepository;
        this.configuracionNegocioRepository = configuracionNegocioRepository;
        this.servicioRepository = servicioRepository;
    }

    @GetMapping("/ping")
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok("pong");
    }

    @GetMapping("/catalogo")
    public ResponseEntity<Map<String, Object>> obtenerCatalogoCompleto() {
        Map<String, Object> respuesta = new HashMap<>();
        List<Granizado> granizados = granizadoRepository.findAll().stream()
                .filter(Granizado::isActivo)
                .sorted((a, b) -> Integer.compare(a.getOrden(), b.getOrden()))
                .toList();
        respuesta.put("granizados", granizados);
        try {
            List<Categoria> cats = categoriaRepository.findAll().stream()
                    .filter(Categoria::isActivo)
                    .sorted((a, b) -> Integer.compare(a.getOrden(), b.getOrden()))
                    .toList();
            respuesta.put("categorias", cats);
        } catch (Exception e) {
            respuesta.put("categorias", List.of());
        }
        respuesta.put("toppings", toppingRepository.findByActivoTrue());
        respuesta.put("banners", bannerRepository.findByActivoTrueOrderByOrdenAsc());
        respuesta.put("configuracion", configuracionNegocioRepository.findFirstByOrderByIdAsc()
                .orElseGet(ConfiguracionNegocio::new));
        try {
            List<Servicio> servs = servicioRepository.findByActivoTrueOrderByOrdenAsc();
            respuesta.put("servicios", servs);
        } catch (Exception e) {
            respuesta.put("servicios", List.of());
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-cache, no-store, max-age=0, must-revalidate")
                .header(HttpHeaders.PRAGMA, "no-cache")
                .header(HttpHeaders.EXPIRES, "0")
                .body(respuesta);
    }

    @GetMapping("/granizados")
    public ResponseEntity<List<Granizado>> listarGranizados(
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String categoria) {
        if (tipo != null && !tipo.isBlank()) {
            return ResponseEntity.ok(granizadoRepository.findByTipoAndActivoTrueOrderByOrdenAsc(tipo.toUpperCase()));
        }
        if (categoria != null && !categoria.isBlank()) {
            return ResponseEntity.ok(granizadoRepository.findByCategoriaSlugAndActivoTrueOrderByOrdenAsc(categoria.toLowerCase()));
        }
        return ResponseEntity.ok(granizadoRepository.findByActivoTrueOrderByOrdenAsc());
    }

    @GetMapping("/premios")
    public ResponseEntity<List<Granizado>> listarPremios() {
        List<Granizado> premios = granizadoRepository.findAll().stream()
                .filter(g -> g.isActivo() && g.isEsPremio())
                .sorted((a, b) -> Integer.compare(a.getPuntosCanje(), b.getPuntosCanje()))
                .toList();
        return ResponseEntity.ok(premios);
    }

    @GetMapping("/toppings")
    public ResponseEntity<?> listarToppings() {
        return ResponseEntity.ok(toppingRepository.findByActivoTrue());
    }

    @GetMapping("/configuracion")
    public ResponseEntity<ConfiguracionNegocio> obtenerConfiguracion() {
        return ResponseEntity.ok(configuracionNegocioRepository.findFirstByOrderByIdAsc()
                .orElseGet(ConfiguracionNegocio::new));
    }
}

