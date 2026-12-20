import { Accordion, AccordionItem } from "@/components/ui/accordion";

export function FaqList({ faqs }: { faqs: { id: string; question: string; answer: string }[] }) {
  return (
    <Accordion type="single" collapsible className="border-t">
      {faqs.map((f) => <AccordionItem key={f.id} value={f.id} title={f.question}><p className="max-w-[68ch] whitespace-pre-line">{f.answer}</p></AccordionItem>)}
    </Accordion>
  );
}
