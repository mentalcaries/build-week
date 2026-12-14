import type { Certificate } from '#lib/types.js';
import {
	certificateCopy,
	certificateFileName,
	formatCertificateDate
} from '#lib/results/results.js';
import {
	fitText,
	memberStartSize,
	projectStartSize,
	teamStartSize,
	type MeasureText
} from './text-fit.js';

const PAPER = '#F7F4EE';
const INK = '#1C2430';
const MUTED = '#59616D';
const RAIL = '#0B1620';
const RAIL_LINE = '#33433B';
const ACCENT = '#0B6B5F';
const MINT = '#64FCE2';

const CANVAS_WIDTH = 3508;
const CANVAS_HEIGHT = 2480;
const DESIGN_WIDTH = 1600;
const SCALE = CANVAS_WIDTH / DESIGN_WIDTH;

function px(value: number): number {
	return value * SCALE;
}

function fitFont(
	context: CanvasRenderingContext2D,
	text: string,
	family: string,
	weight: number,
	startSize: number,
	maxWidth: number,
	minSize: number
): number {
	let size = startSize;
	do {
		context.font = `${weight} ${size}px ${family}`;
		if (context.measureText(text).width <= maxWidth) return size;
		size -= 4;
	} while (size > minSize);
	return size;
}

function measureWith(context: CanvasRenderingContext2D): MeasureText {
	return (text, font) => {
		context.font = font;
		return context.measureText(text).width;
	};
}

async function loadImage(url: string): Promise<HTMLImageElement | null> {
	if (typeof Image === 'undefined') return null;
	const image = new Image();
	image.src = url;
	try {
		await image.decode();
		return image;
	} catch {
		return null;
	}
}

async function loadDocumentFonts(): Promise<void> {
	if (typeof document === 'undefined' || !document.fonts) return;
	await document.fonts.ready;
	const fonts = [
		'700 210px "Chakra Petch"',
		'600 100px "Chakra Petch"',
		'500 80px "IBM Plex Mono"',
		'500 60px "IBM Plex Mono"',
		'400 40px "IBM Plex Mono"'
	];
	await Promise.all(fonts.map((font) => document.fonts.load(font).catch(() => undefined)));
}

function drawTopFade(context: CanvasRenderingContext2D): void {
	const gradient = context.createLinearGradient(0, px(350), 0, px(830));
	gradient.addColorStop(0, 'rgba(11, 22, 32, 0.92)');
	gradient.addColorStop(0.35, 'rgba(11, 22, 32, 0.6)');
	gradient.addColorStop(0.7, 'rgba(11, 22, 32, 0.2)');
	gradient.addColorStop(1, 'rgba(11, 22, 32, 0)');
	context.fillStyle = gradient;
	context.fillRect(0, px(350), px(420), px(480));
}

function drawBottomFade(context: CanvasRenderingContext2D): void {
	const gradient = context.createLinearGradient(0, px(820), 0, px(910));
	gradient.addColorStop(0, 'rgba(11, 22, 32, 0)');
	gradient.addColorStop(1, RAIL);
	context.fillStyle = gradient;
	context.fillRect(0, px(820), px(420), px(90));
}

function drawDots(context: CanvasRenderingContext2D): void {
	const columns = [1180, 1210, 1240];
	const opacities = [0.25, 0.18, 0.12];
	context.fillStyle = ACCENT;
	for (let column = 0; column < columns.length; column += 1) {
		context.globalAlpha = opacities[column] ?? 0.12;
		for (let row = 0; row < 10; row += 1) {
			context.fillRect(px(columns[column] ?? 0), px(800 + row * 22), px(6), px(6));
		}
	}
	context.globalAlpha = 1;
}

export async function renderCertificateCanvas(
	certificate: Certificate
): Promise<HTMLCanvasElement | null> {
	if (typeof document === 'undefined') return null;
	await loadDocumentFonts();
	const [logo, cube] = await Promise.all([
		loadImage('/brand/tripleten-logo.png'),
		loadImage('/brand/certificate-cube.png')
	]);
	const copy = certificateCopy(certificate.awardKind, certificate.joint);

	const canvas = document.createElement('canvas');
	canvas.width = CANVAS_WIDTH;
	canvas.height = CANVAS_HEIGHT;
	const context = canvas.getContext('2d');
	if (!context) return null;

	context.textBaseline = 'top';
	context.textAlign = 'left';

	context.fillStyle = PAPER;
	context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

	context.fillStyle = RAIL;
	context.fillRect(0, 0, px(420), px(1131));

	if (cube) {
		const cropX = cube.width * (0.35 / 1.7);
		const cropWidth = cube.width * (1 / 1.7);
		context.drawImage(cube, cropX, 0, cropWidth, cube.height, 0, px(350), px(420), px(560));
	}

	drawTopFade(context);
	drawBottomFade(context);

	if (logo) {
		context.drawImage(logo, px(50), px(55), px(140), px(98));
	}

	context.fillStyle = PAPER;
	context.font = `500 ${px(22)}px "IBM Plex Mono"`;
	context.fillText('TRIPLETEN', px(50), px(168));

	context.fillStyle = '#A9D8C9';
	context.font = `400 ${px(27)}px "IBM Plex Mono"`;
	context.fillText('BUILD WEEK 2027', px(50), px(210));

	context.fillStyle = RAIL_LINE;
	context.fillRect(px(50), px(245), px(300), px(2));

	context.fillStyle = MINT;
	context.font = `500 ${px(140)}px "IBM Plex Mono"`;
	context.fillText('>_', px(50), px(285));

	context.fillStyle = '#8FB7A6';
	context.font = `400 ${px(17)}px "IBM Plex Mono"`;
	context.fillText('REFERENCE', px(50), px(1000));
	context.fillStyle = PAPER;
	context.font = `400 ${px(24)}px "IBM Plex Mono"`;
	context.fillText(certificate.reference, px(50), px(1025));

	context.save();
	context.globalAlpha = 0.05;
	context.fillStyle = ACCENT;
	context.font = `700 ${px(540)}px "Chakra Petch"`;
	context.fillText('}', px(1100), px(160));
	context.restore();

	drawDots(context);

	context.fillStyle = MUTED;
	context.font = `400 ${px(24)}px "IBM Plex Mono"`;
	context.fillText(copy.kicker.toUpperCase(), px(480), px(75));

	context.fillStyle = MUTED;
	context.font = `400 ${px(30)}px "IBM Plex Mono"`;
	context.fillText('TEAM', px(480), px(245));

	const measure = measureWith(context);

	context.fillStyle = INK;
	const team = fitText({
		text: certificate.teamName,
		family: '"Chakra Petch"',
		weight: 700,
		startSize: px(teamStartSize(certificate.teamName.length)),
		minSize: px(28),
		maxWidth: px(1020),
		maxHeight: px(195),
		lineHeight: 0.95,
		measure
	});
	context.font = `700 ${team.fontSize}px "Chakra Petch"`;
	team.lines.forEach((line, index) => {
		context.fillText(line, px(480), px(285) + index * team.fontSize * 0.95);
	});

	context.fillStyle = MUTED;
	context.font = `400 ${px(24)}px "IBM Plex Mono"`;
	context.fillText('PROJECT', px(480), px(490));

	context.fillStyle = INK;
	const project = fitText({
		text: certificate.projectName,
		family: '"Chakra Petch"',
		weight: 600,
		startSize: px(projectStartSize(certificate.projectName.length)),
		minSize: px(22),
		maxWidth: px(1020),
		maxHeight: px(79),
		lineHeight: 1.12,
		measure
	});
	context.font = `600 ${project.fontSize}px "Chakra Petch"`;
	project.lines.forEach((line, index) => {
		context.fillText(line, px(480), px(528) + index * project.fontSize * 1.12);
	});

	const tagText = copy.awardLabel.toUpperCase();
	const tagFontSize = fitFont(
		context,
		tagText,
		'"IBM Plex Mono"',
		500,
		copy.awardLabel.length > 28 ? px(28) : px(32),
		px(1020) - px(54),
		px(24)
	);
	context.font = `500 ${tagFontSize}px "IBM Plex Mono"`;
	const tagWidth = context.measureText(tagText).width + px(54);
	const tagHeight = px(92);
	const tagX = px(480);
	const tagY = px(617);
	if (copy.outlined) {
		context.strokeStyle = ACCENT;
		context.lineWidth = px(2);
		context.strokeRect(tagX, tagY, tagWidth, tagHeight);
		context.fillStyle = ACCENT;
	} else {
		context.fillStyle = ACCENT;
		context.fillRect(tagX, tagY, tagWidth, tagHeight);
		context.fillStyle = PAPER;
	}
	context.fillText(tagText, tagX + px(27), tagY + (tagHeight - tagFontSize) / 2);

	context.fillStyle = MUTED;
	context.font = `400 ${px(24)}px "IBM Plex Mono"`;
	context.fillText('TEAM MEMBERS', px(480), px(755));

	certificate.members.slice(0, 4).forEach((member, index) => {
		const column = index % 2;
		const row = Math.floor(index / 2);
		const x = px(480) + column * px(450);
		const y = px(795) + row * px(46);
		context.fillStyle = ACCENT;
		context.font = `400 ${px(15)}px "IBM Plex Mono"`;
		context.fillText(String(index + 1).padStart(2, '0'), x, y + px(5));
		context.fillStyle = INK;
		const name = fitText({
			text: member,
			family: '"IBM Plex Mono"',
			weight: 400,
			startSize: px(memberStartSize(member.length)),
			minSize: px(12),
			maxWidth: px(410),
			maxHeight: px(46),
			lineHeight: 1.35,
			measure
		});
		context.font = `400 ${name.fontSize}px "IBM Plex Mono"`;
		name.lines.forEach((line, lineIndex) => {
			context.fillText(line, x + px(40), y + lineIndex * name.fontSize * 1.35);
		});
	});

	context.fillStyle = MUTED;
	context.font = `400 ${px(18)}px "IBM Plex Mono"`;
	context.fillText(copy.posterNote, px(480), px(900));

	context.fillStyle = '#D5CEC1';
	context.fillRect(px(480), px(1015), px(1050), px(2));

	const eventName = certificate.eventName.split(' — ')[0] ?? certificate.eventName;
	const footer = [
		{ label: 'EVENT', value: eventName, x: 480, width: 360 },
		{ label: 'DATES', value: certificate.eventDates, x: 900, width: 360 },
		{
			label: 'ISSUED',
			value: formatCertificateDate(certificate.issuedAt),
			x: 1304,
			width: 200
		}
	];
	for (const item of footer) {
		context.fillStyle = MUTED;
		context.font = `400 ${px(16)}px "IBM Plex Mono"`;
		context.fillText(item.label, px(item.x), px(1040));
		context.fillStyle = INK;
		const valueSize = fitFont(
			context,
			item.value,
			'"IBM Plex Mono"',
			400,
			px(20),
			px(item.width),
			px(14)
		);
		context.font = `400 ${valueSize}px "IBM Plex Mono"`;
		context.fillText(item.value, px(item.x), px(1062));
	}

	return canvas;
}

export async function downloadCertificatePng(certificate: Certificate): Promise<boolean> {
	const canvas = await renderCertificateCanvas(certificate);
	if (!canvas || typeof document === 'undefined') return false;
	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
	if (!blob) return false;

	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = certificateFileName(certificate);
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
	return true;
}

export async function downloadCertificatePdf(certificate: Certificate): Promise<boolean> {
	const canvas = await renderCertificateCanvas(certificate);
	if (!canvas || typeof document === 'undefined') return false;
	const jpeg = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, 'image/jpeg', 0.92)
	);
	if (!jpeg) return false;

	const bytes = new Uint8Array(await jpeg.arrayBuffer());
	const encoder = new TextEncoder();
	const parts: Uint8Array[] = [];
	const offsets: number[] = [0];
	let length = 0;

	function write(text: string): void {
		const data = encoder.encode(text);
		parts.push(data);
		length += data.length;
	}

	function writeBytes(data: Uint8Array): void {
		parts.push(data);
		length += data.length;
	}

	const object = (number: number) => {
		offsets[number] = length;
	};

	write('%PDF-1.4\n');
	object(1);
	write('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
	object(2);
	write('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
	object(3);
	write(
		'3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'
	);
	object(4);
	write(
		`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${CANVAS_WIDTH} /Height ${CANVAS_HEIGHT} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`
	);
	writeBytes(bytes);
	write('\nendstream\nendobj\n');

	const content = 'q\n841.89 0 0 595.28 0 0 cm\n/Im0 Do\nQ\n';
	object(5);
	write(`5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

	const xrefStart = length;
	write('xref\n0 6\n0000000000 65535 f \n');
	for (let index = 1; index <= 5; index += 1) {
		write(`${String(offsets[index]).padStart(10, '0')} 00000 n \n`);
	}
	write(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

	const pdf = new Blob(parts as BlobPart[], { type: 'application/pdf' });
	const url = URL.createObjectURL(pdf);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = certificateFileName(certificate).replace(/\.png$/, '.pdf');
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
	return true;
}
