package com.granizados.app.controller;

import com.granizados.app.model.Servicio;
import com.granizados.app.model.SolicitudServicio;
import com.granizados.app.repository.ServicioRepository;
import com.granizados.app.repository.SolicitudServicioRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/servicios")
@CrossOrigin(origins = "*")
public class AdminServicioController {

    private final ServicioRepository servicioRepository;
    private final SolicitudServicioRepository solicitudServicioRepository;

    public AdminServicioController(ServicioRepository servicioRepository, SolicitudServicioRepository solicitudServicioRepository) {
        this.servicioRepository = servicioRepository;
        this.solicitudServicioRepository = solicitudServicioRepository;
    }

    // ==========================================
    // GESTIÓN DE SERVICIOS
    // ==========================================
    @GetMapping
    public ResponseEntity<List<Servicio>> listarServiciosAdmin() {
        return ResponseEntity.ok(servicioRepository.findAllByOrderByOrdenAsc());
    }

    @PostMapping
    public ResponseEntity<?> guardarServicio(@RequestBody Servicio servicio) {
        if (servicio.getNombre() == null || servicio.getNombre().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "El título del servicio es obligatorio"));
        }

        Servicio target = null;
        if (servicio.getId() != null && !servicio.getId().isBlank()) {
            target = servicioRepository.findById(servicio.getId()).orElse(null);
        }

        if (target != null) {
            target.setNombre(servicio.getNombre().trim());
            target.setDescripcion(servicio.getDescripcion());
            target.setImagenUrl(servicio.getImagenUrl());
            target.setCaracteristicas(servicio.getCaracteristicas() != null ? servicio.getCaracteristicas() : target.getCaracteristicas());
            target.setPrecioReferencia(servicio.getPrecioReferencia());
            target.setPrecioTexto(servicio.getPrecioTexto());
            if (servicio.getOrden() > 0) target.setOrden(servicio.getOrden());
            target.setActivo(servicio.isActivo());
            if (servicio.getAjusteImagen() != null) target.setAjusteImagen(servicio.getAjusteImagen());
            Servicio actualizado = servicioRepository.save(target);
            return ResponseEntity.ok(Map.of("exito", true, "servicio", actualizado));
        }

        if (servicio.getOrden() <= 0) {
            servicio.setOrden((int) servicioRepository.count() + 1);
        }
        servicio.setFechaCreacion(LocalDateTime.now());
        Servicio nuevo = servicioRepository.save(servicio);
        return ResponseEntity.ok(Map.of("exito", true, "servicio", nuevo));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizarServicio(@PathVariable String id, @RequestBody Servicio servicio) {
        Servicio target = servicioRepository.findById(id).orElse(null);
        if (target == null) {
            return ResponseEntity.notFound().build();
        }
        if (servicio.getNombre() != null && !servicio.getNombre().isBlank()) {
            target.setNombre(servicio.getNombre().trim());
        }
        target.setDescripcion(servicio.getDescripcion());
        target.setImagenUrl(servicio.getImagenUrl());
        if (servicio.getCaracteristicas() != null) {
            target.setCaracteristicas(servicio.getCaracteristicas());
        }
        target.setPrecioReferencia(servicio.getPrecioReferencia());
        target.setPrecioTexto(servicio.getPrecioTexto());
        if (servicio.getOrden() > 0) target.setOrden(servicio.getOrden());
        target.setActivo(servicio.isActivo());
        if (servicio.getAjusteImagen() != null) target.setAjusteImagen(servicio.getAjusteImagen());
        Servicio guardado = servicioRepository.save(target);
        return ResponseEntity.ok(Map.of("exito", true, "servicio", guardado));
    }

    @PatchMapping("/{id}/toggle-activo")
    public ResponseEntity<?> toggleActivo(@PathVariable String id) {
        Servicio s = servicioRepository.findById(id).orElse(null);
        if (s == null) return ResponseEntity.notFound().build();
        s.setActivo(!s.isActivo());
        servicioRepository.save(s);
        return ResponseEntity.ok(Map.of("exito", true, "activo", s.isActivo(), "id", s.getId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminarServicio(@PathVariable String id) {
        if (!servicioRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        servicioRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("exito", true, "mensaje", "Servicio eliminado correctamente"));
    }

    // ==========================================
    // SOLICITUDES DE COTIZACIÓN DE SERVICIOS
    // ==========================================
    @GetMapping("/solicitudes")
    public ResponseEntity<List<SolicitudServicio>> listarSolicitudes() {
        return ResponseEntity.ok(solicitudServicioRepository.findAllByOrderByFechaCreacionDesc());
    }

    @PatchMapping("/solicitudes/{id}/estado")
    public ResponseEntity<?> cambiarEstadoSolicitud(@PathVariable String id, @RequestBody Map<String, String> body) {
        SolicitudServicio sol = solicitudServicioRepository.findById(id).orElse(null);
        if (sol == null) return ResponseEntity.notFound().build();
        String nuevoEstado = body.get("estado");
        if (nuevoEstado != null && !nuevoEstado.isBlank()) {
            sol.setEstado(nuevoEstado.toUpperCase());
            solicitudServicioRepository.save(sol);
        }
        return ResponseEntity.ok(Map.of("exito", true, "solicitud", sol));
    }

    @DeleteMapping("/solicitudes/{id}")
    public ResponseEntity<?> eliminarSolicitud(@PathVariable String id) {
        if (!solicitudServicioRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        solicitudServicioRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("exito", true, "mensaje", "Solicitud eliminada"));
    }
}
