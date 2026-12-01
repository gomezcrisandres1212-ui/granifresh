package com.granizados.app.controller;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PingController {

    private static final String NO_CACHE_HEADER = CacheControl.noStore().mustRevalidate().getHeaderValue();

    @RequestMapping(value = "/ping", method = { RequestMethod.GET, RequestMethod.HEAD })
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, MediaType.TEXT_PLAIN_VALUE)
                .header(HttpHeaders.CACHE_CONTROL, NO_CACHE_HEADER)
                .header(HttpHeaders.PRAGMA, "no-cache")
                .contentLength(4)
                .body("pong");
    }

    @RequestMapping(value = "/health", method = { RequestMethod.GET, RequestMethod.HEAD })
    public ResponseEntity<String> health() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, MediaType.TEXT_PLAIN_VALUE)
                .header(HttpHeaders.CACHE_CONTROL, NO_CACHE_HEADER)
                .header(HttpHeaders.PRAGMA, "no-cache")
                .contentLength(2)
                .body("ok");
    }
}
