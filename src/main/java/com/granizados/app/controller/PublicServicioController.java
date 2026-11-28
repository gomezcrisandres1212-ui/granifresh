package com.granizados.app.controller;

import com.granizados.app.model.Servicio;
import com.granizados.app.model.SolicitudServicio;
import com.granizados.app.repository.ServicioRepository;
import com.granizados.app.repository.SolicitudServicioRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public/servicios")
@CrossOrigin(origins = "*")
public class PublicServicioController {

    private final ServicioRepository servicioRepository;
    private final SolicitudServicioRepository solicitudServicioRepository;

    public PublicServicioController(ServicioRepository servicioRepository, SolicitudServicioRepository solicitudServicioRepository) {
        this.servicioRepository = servicioRepository;
        this.solicitudServicioRepository = solicitudServicioRepository;
    }

    @GetMapping
    public ResponseEntity<List<Servicio>> listarServiciosPublicos() {
        return ResponseEntity.ok(servicioRepository.findByActivoTrueOrderByOrdenAsc());
    }

    @PostMapping("/solicitud")
    public ResponseEntity<?> registrarSolicitudServicio(@RequestBody SolicitudServicio solicitud) {
        if (solicitud.getClienteNombre() == null || solicitud.getClienteNombre().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "El nombre es obligatorio"));
        }
        if (solicitud.getClienteTelefono() == null || solicitud.getClienteTelefono().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "El teléfono de WhatsApp es obligatorio"));
        }
        if (solicitud.getFechaEvento() == null || solicitud.getFechaEvento().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "La fecha del evento es obligatoria"));
        }
        if (solicitud.getLugarEvento() == null || solicitud.getLugarEvento().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "El lugar o barrio del evento es obligatorio"));
        }
        if (solicitud.getDescripcion() == null || solicitud.getDescripcion().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "La descripción de lo que deseas es obligatoria"));
        }

        solicitud.setEstado("PENDIENTE");
        SolicitudServicio guardada = solicitudServicioRepository.save(solicitud);

        return ResponseEntity.ok(Map.of(
                "exito", true,
                "mensaje", "Solicitud de servicio registrada correctamente",
                "solicitud", guardada
        ));
    }
}
