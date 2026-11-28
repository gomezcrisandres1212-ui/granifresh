package com.granizados.app.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Document(collection = "servicios")
public class Servicio {

    @Id
    private String id;
    private String nombre;
    private String descripcion;
    private String imagenUrl;
    private List<String> caracteristicas = new ArrayList<>(); // Lo que incluye / con lo que cuenta
    private Double precioReferencia;
    private String precioTexto; // Ej: "Desde $180.000" o "Cotización a medida"
    private int orden;
    private boolean activo;
    private Map<String, Object> ajusteImagen = new HashMap<>();
    private LocalDateTime fechaCreacion;

    public Servicio() {
        this.activo = true;
        this.fechaCreacion = LocalDateTime.now();
        this.caracteristicas = new ArrayList<>();
        this.ajusteImagen = new HashMap<>();
    }

    public Servicio(String nombre, String descripcion, String imagenUrl, List<String> caracteristicas, Double precioReferencia, String precioTexto, int orden) {
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.imagenUrl = imagenUrl;
        this.caracteristicas = caracteristicas != null ? caracteristicas : new ArrayList<>();
        this.precioReferencia = precioReferencia;
        this.precioTexto = precioTexto;
        this.orden = orden;
        this.activo = true;
        this.fechaCreacion = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public String getImagenUrl() { return imagenUrl; }
    public void setImagenUrl(String imagenUrl) { this.imagenUrl = imagenUrl; }

    public List<String> getCaracteristicas() { return caracteristicas; }
    public void setCaracteristicas(List<String> caracteristicas) { this.caracteristicas = caracteristicas; }

    public Double getPrecioReferencia() { return precioReferencia; }
    public void setPrecioReferencia(Double precioReferencia) { this.precioReferencia = precioReferencia; }

    public String getPrecioTexto() { return precioTexto; }
    public void setPrecioTexto(String precioTexto) { this.precioTexto = precioTexto; }

    public int getOrden() { return orden; }
    public void setOrden(int orden) { this.orden = orden; }

    public boolean isActivo() { return activo; }
    public void setActivo(boolean activo) { this.activo = activo; }

    public Map<String, Object> getAjusteImagen() { return ajusteImagen; }
    public void setAjusteImagen(Map<String, Object> ajusteImagen) { this.ajusteImagen = ajusteImagen != null ? ajusteImagen : new HashMap<>(); }

    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
    public void setFechaCreacion(LocalDateTime fechaCreacion) { this.fechaCreacion = fechaCreacion; }
}
