export const FUSO = "America/Sao_Paulo";

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, ...o });
const curta = f({ day: "2-digit", month: "2-digit", year: "numeric" });
const completa = f({ day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const dataHora = (v: string | Date) => completa.format(new Date(v)).replace(",", " às");
export const data = (v: string | Date) => curta.format(new Date(v));
/** Datas sem hora ("2026-12-26") não podem passar por fuso, senão voltam um dia. */
export const dataPura = (v: string) => v.split("-").reverse().join("/");
export const hojeISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date());

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const mesCurto = (v: string) => `${MESES[+v.slice(5, 7) - 1]}/${v.slice(2, 4)}`;
export const mesLongo = (v: string) => `${MESES_LONGOS[+v.slice(5, 7) - 1]} de ${v.slice(0, 4)}`;
export const intervaloDoMes = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return { inicio: `${mes}-01`, fim: `${mes}-${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, "0")}` };
};
export const DATA_VALIDA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const MES_VALIDO = /^\d{4}-(0[1-9]|1[0-2])$/;
