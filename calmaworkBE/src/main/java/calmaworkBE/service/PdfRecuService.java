package calmaworkBE.service;

import calmaworkBE.dto.RecuResponse;
import calmaworkBE.entities.SubscriptionPayment;
import calmaworkBE.entities.enums.TypeReservation;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

/** US17 : génération d'un reçu de paiement au format PDF via OpenPDF. */
@Service
public class PdfRecuService {

    private static final Color NAVY   = new Color(26,  54,  93);
    private static final Color ORANGE = new Color(230, 81,  0);
    private static final Color MUTED  = new Color(100, 116, 139);
    private static final Color BORDER = new Color(226, 232, 240);

    public byte[] generer(RecuResponse recu) {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 56, 56, 56, 56);
        try {
            PdfWriter.getInstance(doc, baos);
            doc.open();
            addContent(doc, recu);
        } catch (DocumentException e) {
            throw new RuntimeException("Erreur lors de la génération du PDF", e);
        } finally {
            doc.close();
        }
        return baos.toByteArray();
    }

    public byte[] genererRecuAbonnement(SubscriptionPayment payment) {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 56, 56, 56, 56);
        try {
            PdfWriter.getInstance(doc, baos);
            doc.open();
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, NAVY);
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 10, MUTED);
            Font refFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, ORANGE);
            Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, NAVY);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA, 10, MUTED);
            Font valueFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new Color(30, 41, 59));

            Paragraph title = new Paragraph("REÇU D'ABONNEMENT", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            doc.add(title);
            Paragraph company = new Paragraph("Calma WorkSpace", subFont);
            company.setAlignment(Element.ALIGN_CENTER);
            company.setSpacingAfter(12);
            doc.add(company);
            Paragraph ref = new Paragraph("Référence : " + payment.getReference(), refFont);
            ref.setAlignment(Element.ALIGN_CENTER);
            ref.setSpacingAfter(16);
            doc.add(ref);
            addDivider(doc);

            addSection(doc, "Paiement", sectionFont);
            doc.add(buildTable(labelFont, valueFont,
                    new String[]{"Date", payment.getPaymentDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"))},
                    new String[]{"Mode de règlement", libelleModePaiement(payment.getMethod().name())},
                    new String[]{"Montant", payment.getAmount() + " " + payment.getCurrency()},
                    new String[]{"Agent", payment.getAgent().getPrenom() + " " + payment.getAgent().getNom()}));

            addSection(doc, "Abonnement", sectionFont);
            doc.add(buildTable(labelFont, valueFont,
                    new String[]{"Formule", payment.getSubscription().getPlanName()},
                    new String[]{"Période couverte", payment.getPeriodStart().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))
                            + " – " + payment.getPeriodEnd().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))},
                    new String[]{"Durée", "Un mois"}));

            addSection(doc, "Inscrit", sectionFont);
            doc.add(buildTable(labelFont, valueFont,
                    new String[]{"Nom", payment.getUser().getPrenom() + " " + payment.getUser().getNom()},
                    new String[]{"Email", payment.getUser().getEmail()}));
            Paragraph footer = new Paragraph("Ce document fait foi de paiement · Calma WorkSpace", subFont);
            footer.setAlignment(Element.ALIGN_CENTER);
            footer.setSpacingBefore(32);
            doc.add(footer);
        } catch (DocumentException e) {
            throw new RuntimeException("Erreur lors de la génération du PDF", e);
        } finally {
            doc.close();
        }
        return baos.toByteArray();
    }

    private void addContent(Document doc, RecuResponse recu) throws DocumentException {
        Font titleFont   = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, NAVY);
        Font subFont     = FontFactory.getFont(FontFactory.HELVETICA,      10, MUTED);
        Font refFont     = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, ORANGE);
        Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, NAVY);
        Font labelFont   = FontFactory.getFont(FontFactory.HELVETICA,      10, MUTED);
        Font valueFont   = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new Color(30, 41, 59));

        Paragraph title = new Paragraph("REÇU DE PAIEMENT", titleFont);
        title.setAlignment(Element.ALIGN_CENTER);
        doc.add(title);

        Paragraph company = new Paragraph("Calma WorkSpace", subFont);
        company.setAlignment(Element.ALIGN_CENTER);
        company.setSpacingAfter(12);
        doc.add(company);

        Paragraph ref = new Paragraph("Référence : " + recu.referenceRecu(), refFont);
        ref.setAlignment(Element.ALIGN_CENTER);
        ref.setSpacingAfter(16);
        doc.add(ref);

        addDivider(doc);

        addSection(doc, "Paiement", sectionFont);
        doc.add(buildTable(labelFont, valueFont,
                new String[]{ "Date",             recu.datePaiement() },
                new String[]{ "Mode de règlement", libelleModePaiement(recu.modePaiement()) },
                new String[]{ "Montant",           recu.montant() + " " + recu.devise() },
                new String[]{ "Agent",             recu.agentNom() }
        ));

        addSection(doc, "Réservation", sectionFont);
        String typeLabel = TypeReservation.GROUPE == recu.typeReservation()
                ? "Groupe (" + recu.nombreParticipants() + " pers.)"
                : "Individuelle";
        doc.add(buildTable(labelFont, valueFont,
                new String[]{ "Salle",   recu.salleNom() + " – " + recu.salleTypeLibelle() },
                new String[]{ "Date",    recu.date() },
                new String[]{ "Horaire", recu.heureDebut() + " – " + recu.heureFin() },
                new String[]{ "Type",    typeLabel }
        ));

        addSection(doc, "Inscrit", sectionFont);
        doc.add(buildTable(labelFont, valueFont,
                new String[]{ "Nom",    recu.inscritNom() },
                new String[]{ "Email",  recu.inscritEmail() },
                new String[]{ "Profil", recu.inscritProfil() != null ? recu.inscritProfil() : "—" }
        ));

        Paragraph footer = new Paragraph(
                "Ce document fait foi de paiement · Calma WorkSpace", subFont);
        footer.setAlignment(Element.ALIGN_CENTER);
        footer.setSpacingBefore(32);
        doc.add(footer);
    }

    private String libelleModePaiement(String mode) {
        return switch (mode) {
            case "ESPECES" -> "Espèces";
            case "CARTE" -> "Carte bancaire";
            default -> "Paiement en ligne (historique)";
        };
    }

    private void addDivider(Document doc) throws DocumentException {
        PdfPTable line = new PdfPTable(1);
        line.setWidthPercentage(100);
        PdfPCell cell = new PdfPCell();
        cell.setFixedHeight(2);
        cell.setBackgroundColor(BORDER);
        cell.setBorder(Rectangle.NO_BORDER);
        line.addCell(cell);
        line.setSpacingAfter(16);
        line.setSpacingBefore(4);
        doc.add(line);
    }

    private void addSection(Document doc, String text, Font font) throws DocumentException {
        Paragraph p = new Paragraph(text, font);
        p.setSpacingBefore(20);
        p.setSpacingAfter(8);
        doc.add(p);
    }

    private PdfPTable buildTable(Font labelFont, Font valueFont, String[]... rows)
            throws DocumentException {
        PdfPTable table = new PdfPTable(2);
        table.setWidthPercentage(100);
        table.setWidths(new float[]{ 1.2f, 2.8f });
        table.setSpacingAfter(4);
        for (String[] row : rows) {
            PdfPCell lc = new PdfPCell(new Phrase(row[0], labelFont));
            lc.setBorder(Rectangle.NO_BORDER);
            lc.setPaddingTop(5);
            lc.setPaddingBottom(5);
            PdfPCell vc = new PdfPCell(new Phrase(row[1], valueFont));
            vc.setBorder(Rectangle.NO_BORDER);
            vc.setPaddingTop(5);
            vc.setPaddingBottom(5);
            table.addCell(lc);
            table.addCell(vc);
        }
        return table;
    }
}
