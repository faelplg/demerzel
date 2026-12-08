declare function diagnostic(message: string): void;
declare const value: string;

// These literals must be reported with their source locations.
diagnostic("launched ou collected");
diagnostic(`tab ${value} repetido`);
diagnostic("[PEDIDO]");
diagnostic(("proximo " + `passo`));
diagnostic(`Check ${"ARQUIVO"} now`);

// These are English identifiers or separate expressions. The Portuguese
// comment and regular expression are also outside the literal scan.
diagnostic("layout tabs are outstanding");
diagnostic("ou_status");
diagnostic("proximo " + value + "passo");
diagnostic("proximo ");
// próximo passo
const pattern = /ou|arquivo/iu;
diagnostic("passo");
