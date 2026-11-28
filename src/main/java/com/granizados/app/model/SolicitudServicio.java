package com.granizados.app.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;

@Document(collection = "solicitudes_servicios")
public class SolicitudServicio {

    @Id
    private String id;
    private String servicioId;
    private String servicioNombre;
    private String clienteNombre;
    private String clienteTelefono;
    private String fechaEvento;
    private String lugarEvento;
    private String descripcion;
    private String estado; // PENDIENTE, CONTACTADO, CONFIRMADO, CANCELADO
    private LocalDateTime fechaCreacion;

    public SolicitudServicio() {
        this.estado = "PENDIENTE";
        this.fechaCreacion = LocalDateTime.now();
    }

    public SolicitudServicio(String servicioId, String servicioNombre, String clienteNombre, String clienteTelefono, String fechaEvento, String lugarEvento, String descripcion) {
        this.servicioId = servicioId;
        this.servicioNombre = servicioNombre;
        this.clienteNombre = clienteNombre;
        this.clienteTelefono = clienteTelefono;
        this.fechaEvento = fechaEvento;
        this.lugarEvento = lugarEvento;
        this.descripcion = descripcion;
        this.estado = "PENDIENTE";
        this.fechaCreacion = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getServicioId() { return servicioId; }
    public void setServicioId(String servicioId) { this.servicioId = servicioId; }

    public String getServicioNombre() { return servicioNombre; }
    public void setServicioNombre(String servicioNombre) { this.servicioNombre = servicioNombre; }

    public String getClienteNombre() { return clienteNombre; }
    public void setClienteNombre(String clienteNombre) { this.clienteNombre = clienteNombre; }

    public String getClienteTelefono() { return clienteTelefono; }
    public void setClienteTelefono(String clienteTelefono) { this.clienteTelefono = clienteTelefono; }

    public String getFechaEvento() { return fechaEvento; }
    public void setFechaEvento(String fechaEvento) { this.fechaEvento = fechaEvento; }

    public String getLugarEvento() { return lugarEvento; }
    public void setLugarEvento(String lugarEvento) { this.lugarEvento = lugarEvento; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
    public void setFechaCreacion(LocalDateTime fechaCreacion) { this.fechaCreacion = fechaCreacion; }
}
