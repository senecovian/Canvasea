const TERM = /^(-(?:brand-[\w-]+|firefox(?:view|labs|-home|-suggest)-brand-name)[ \t]*=[ \t]*)(?:Mozilla )?Firefox/gm;

export const rebrand = text => text.replace(TERM, "$1Canvasfox").replaceAll("{ -brand-short-name } is designed by", "Canvasfox runs on Firefox, designed by");

export const ownCopy = path => /[\\/]canvasfox[\\/](firefox|Firefox\.app[\\/]Contents[\\/]Resources)$/i.test(path);
