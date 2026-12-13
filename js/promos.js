(() => {
    const grid = document.getElementById('promos-grid');
    const updatedEl = document.getElementById('promos-updated');

    if (!grid) return;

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
        const isLowest = hasCurrent && hasLowest && produto.preco_atual === produto.menor_preco;

        const price = document.createElement('span');
        price.className = hasCurrent ? 'promo-price' : 'promo-price promo-price--pending';
        price.textContent = hasCurrent ? formatBRL(produto.preco_atual) : 'Preço a preencher';
        priceRow.appendChild(price);

        if (isLowest) {
            const badge = document.createElement('span');
            badge.className = 'promo-badge';
            badge.textContent = 'MENOR PREÇO';
            priceRow.appendChild(badge);
        }
        pricing.appendChild(priceRow);

        const lowest = document.createElement('p');
        lowest.className = 'promo-lowest';
        if (hasLowest) {
            const dateStr = formatDateBR(produto.menor_preco_data);
            lowest.textContent = dateStr
                ? `menor preço: ${formatBRL(produto.menor_preco)} em ${dateStr}`
                : `menor preço: ${formatBRL(produto.menor_preco)}`;
        } else {
            lowest.textContent = 'menor preço: a registrar';
        }
        pricing.appendChild(lowest);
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

            grid.innerHTML = '';

            if (produtos.length === 0) {
                const empty = document.createElement('p');
                empty.className = 'promos-status';
                empty.textContent = 'Nenhuma oferta cadastrada no momento.';
                grid.appendChild(empty);
                return;
            }

            const fragment = document.createDocumentFragment();
            for (const produto of produtos) {
                fragment.appendChild(createPromoCard(produto));
            }
            grid.appendChild(fragment);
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
