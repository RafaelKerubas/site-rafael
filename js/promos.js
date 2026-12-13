(() => {
    const grid = document.getElementById('promos-grid');
    const updatedEl = document.getElementById('promos-updated');
    const filtersEl = document.getElementById('promos-filters');

    if (!grid) return;

    let sortedProdutos = [];
    let activeCategory = 'todas';

    function formatBRL(value) {
        return 'R$ ' + value.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function formatDateBR(isoDate) {
        if (!isoDate || typeof isoDate !== 'string') return '';
        const parts = isoDate.split('-');
        if (parts.length !== 3) return isoDate;
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }

    function isLowestPrice(produto) {
        return (
            typeof produto.preco_atual === 'number' &&
            typeof produto.menor_preco === 'number' &&
            produto.preco_atual <= produto.menor_preco
        );
    }

    function getOfferMeter(precoAtual, menorPreco) {
        const pctAbove = ((precoAtual - menorPreco) / menorPreco) * 100;
        const clamped = Math.min(50, Math.max(0, pctAbove));
        const markerPos = (clamped / 50) * 100;

        let label = 'foge';
        let tier = 'foge';
        if (pctAbove <= 0) {
            label = 'precinho';
            tier = 'precinho';
        } else if (pctAbove <= 5) {
            label = 'muito bom';
            tier = 'muito-bom';
        } else if (pctAbove <= 15) {
            label = 'bom';
            tier = 'bom';
        } else if (pctAbove <= 30) {
            label = 'espera';
            tier = 'espera';
        }

        return { pctAbove, markerPos, label, tier };
    }

    function createPromoCard(produto) {
        const card = document.createElement('article');
        card.className = 'promo-card';

        const thumbWrap = document.createElement('div');
        thumbWrap.className = 'promo-thumb-wrap';

        const img = document.createElement('img');
        img.className = 'promo-thumb';
        img.src = produto.foto || '';
        img.alt = produto.nome || 'Produto recomendado';
        img.loading = 'lazy';
        thumbWrap.appendChild(img);
        card.appendChild(thumbWrap);

        const body = document.createElement('div');
        body.className = 'promo-body';

        const metaRow = document.createElement('div');
        metaRow.className = 'promo-meta-row';

        const category = document.createElement('span');
        category.className = 'promo-category';
        category.textContent = produto.categoria || '';
        metaRow.appendChild(category);

        if (produto.loja) {
            const store = document.createElement('span');
            store.className = 'promo-store';
            store.textContent = produto.loja;
            metaRow.appendChild(store);
        }
        body.appendChild(metaRow);

        const title = document.createElement('h3');
        title.className = 'promo-title';
        title.textContent = produto.nome || '';
        body.appendChild(title);

        const pricing = document.createElement('div');
        pricing.className = 'promo-pricing';

        const priceRow = document.createElement('div');
        priceRow.className = 'promo-price-row';

        const hasCurrent = typeof produto.preco_atual === 'number';
        const hasLowest = typeof produto.menor_preco === 'number';

        const price = document.createElement('span');
        price.className = hasCurrent ? 'promo-price' : 'promo-price promo-price--pending';
        price.textContent = hasCurrent ? formatBRL(produto.preco_atual) : 'Preço a preencher';
        priceRow.appendChild(price);

        if (produto.preco_nota) {
            const priceNote = document.createElement('span');
            priceNote.className = 'promo-price-note';
            priceNote.textContent = produto.preco_nota;
            priceRow.appendChild(priceNote);
        }

        pricing.appendChild(priceRow);

        if (hasCurrent && hasLowest && produto.menor_preco > 0) {
            const meterData = getOfferMeter(produto.preco_atual, produto.menor_preco);

            const meter = document.createElement('div');
            meter.className = 'promo-meter';

            const meterRow = document.createElement('div');
            meterRow.className = 'promo-meter-row';

            const track = document.createElement('div');
            track.className = 'promo-meter-track';
            track.setAttribute('aria-hidden', 'true');

            const marker = document.createElement('span');
            marker.className = 'promo-meter-marker';
            marker.style.left = `${meterData.markerPos.toFixed(1)}%`;
            track.appendChild(marker);

            const meterLabel = document.createElement('span');
            meterLabel.className = `promo-meter-label promo-meter-label--${meterData.tier}`;
            meterLabel.textContent = meterData.label;

            meterRow.appendChild(track);
            meterRow.appendChild(meterLabel);
            meter.appendChild(meterRow);

            const lowest = document.createElement('p');
            lowest.className = 'promo-lowest';
            const lowestText = `menor já visto: ${formatBRL(produto.menor_preco)}`;
            if (produto.preco_atual > produto.menor_preco) {
                const pctRounded = Math.round(meterData.pctAbove);
                lowest.textContent = `${lowestText} · +${pctRounded}% acima do menor`;
            } else {
                lowest.textContent = lowestText;
            }
            meter.appendChild(lowest);
            pricing.appendChild(meter);
        } else {
            const lowest = document.createElement('p');
            lowest.className = 'promo-lowest';
            lowest.textContent = 'menor já visto: a registrar';
            pricing.appendChild(lowest);
        }

        body.appendChild(pricing);

        if (produto.nota) {
            const note = document.createElement('p');
            note.className = 'promo-note';
            note.textContent = produto.nota;
            body.appendChild(note);
        }

        const cta = document.createElement('a');
        cta.className = 'button promo-btn';
        cta.href = produto.link_afiliado || '#';
        cta.target = '_blank';
        cta.rel = 'sponsored nofollow noopener';
        cta.textContent = 'Ver oferta \u2192';
        body.appendChild(cta);

        card.appendChild(body);
        return card;
    }

    function renderGrid() {
        grid.innerHTML = '';

        const filtered = activeCategory === 'todas'
            ? sortedProdutos
            : sortedProdutos.filter((p) => p.categoria === activeCategory);

        if (filtered.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'promos-status';
            empty.textContent = 'Nenhuma oferta encontrada nesta categoria.';
            grid.appendChild(empty);
            return;
        }

        const fragment = document.createDocumentFragment();
        for (const produto of filtered) {
            fragment.appendChild(createPromoCard(produto));
        }
        grid.appendChild(fragment);
    }

    function renderFilters(produtos) {
        if (!filtersEl) return;

        const categories = ['todas'];
        for (const p of produtos) {
            if (p.categoria && !categories.includes(p.categoria)) {
                categories.push(p.categoria);
            }
        }

        filtersEl.innerHTML = '';
        for (const cat of categories) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = cat === activeCategory
                ? 'promo-filter-btn promo-filter-btn--active'
                : 'promo-filter-btn';
            btn.setAttribute('aria-pressed', String(cat === activeCategory));
            btn.textContent = `[${cat}]`;
            btn.addEventListener('click', () => {
                if (activeCategory === cat) return;
                activeCategory = cat;
                for (const child of filtersEl.querySelectorAll('.promo-filter-btn')) {
                    const isActive = child.textContent === `[${cat}]`;
                    child.classList.toggle('promo-filter-btn--active', isActive);
                    child.setAttribute('aria-pressed', String(isActive));
                }
                renderGrid();
            });
            filtersEl.appendChild(btn);
        }

        filtersEl.hidden = categories.length <= 1;
    }

    async function loadPromos() {
        try {
            const response = await fetch('promos.json', { cache: 'no-store' });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            const produtos = Array.isArray(data.produtos) ? data.produtos : [];

            if (updatedEl && data.atualizado_em) {
                updatedEl.textContent = `atualizado em ${formatDateBR(data.atualizado_em)}`;
                updatedEl.hidden = false;
            }

            const lowestGroup = [];
            const otherGroup = [];
            for (const p of produtos) {
                if (isLowestPrice(p)) {
                    lowestGroup.push(p);
                } else {
                    otherGroup.push(p);
                }
            }
            sortedProdutos = [...lowestGroup, ...otherGroup];

            renderFilters(produtos);
            renderGrid();
        } catch (err) {
            grid.innerHTML = '';
            const errorMsg = document.createElement('p');
            errorMsg.className = 'promos-status promos-status--error';
            errorMsg.textContent = 'Não foi possível carregar as ofertas agora.';
            grid.appendChild(errorMsg);
        }
    }

    loadPromos();
})();
