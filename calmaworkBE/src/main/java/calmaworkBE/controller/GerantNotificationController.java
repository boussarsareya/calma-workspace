package calmaworkBE.controller;

import calmaworkBE.dto.NotificationAdminStatsResponse;
import calmaworkBE.dto.NotificationResponse;
import calmaworkBE.service.impl.NotificationCenterService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/gerant/notifications")
@PreAuthorize("hasRole('GERANT')")
@RequiredArgsConstructor
public class GerantNotificationController {
    private final NotificationCenterService notificationService;

    @GetMapping("/stats")
    public NotificationAdminStatsResponse statistiques() {
        return notificationService.statistiques();
    }

    @GetMapping
    public List<NotificationResponse> recentes(@RequestParam(required = false) String status) {
        return notificationService.recentes(status);
    }

    @PostMapping("/{id}/retry")
    public NotificationResponse relancer(@PathVariable Long id) {
        return notificationService.relancer(id);
    }
}
