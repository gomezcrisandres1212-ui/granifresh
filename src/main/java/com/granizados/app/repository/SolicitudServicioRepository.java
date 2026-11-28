package com.granizados.app.repository;

import com.granizados.app.model.SolicitudServicio;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SolicitudServicioRepository extends MongoRepository<SolicitudServicio, String> {
    List<SolicitudServicio> findAllByOrderByFechaCreacionDesc();
    long countByEstado(String estado);
}
