package com.granizados.app.controller;

import com.granizados.app.service.CloudinaryService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminUploadController {

    private final CloudinaryService cloudinaryService;

    public AdminUploadController(CloudinaryService cloudinaryService) {
        this.cloudinaryService = cloudinaryService;
    }

    @PostMapping("/upload-image")
    public ResponseEntity<?> uploadImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "carpeta", defaultValue = "general") String carpeta) {
        try {
            String url = cloudinaryService.subirImagen(file, carpeta);
            return ResponseEntity.ok(Map.of(
                    "ok", true,
                    "url", url,
                    "mensaje", "Imagen subida exitosamente a Cloudinary"
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "ok", false,
                    "mensaje", e.getMessage()
            ));
        }
    }
}
