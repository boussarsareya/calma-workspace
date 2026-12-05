package calmaworkBE.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class SubscriptionRenewalJob {
    private final SubscriptionService subscriptionService;

    @Scheduled(cron = "${calma.subscription.lifecycle-cron:0 10 0 * * *}")
    public void processerEcheances() {
        subscriptionService.traiterEcheances();
    }
}
