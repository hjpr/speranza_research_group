import { useEffect, useState } from 'react';
import { View, Text, Container, Card, Divider, TextField, Button, Select, Overlay, Tooltip } from 'reshaped';
import { Trash2, Pencil, Weight, Layers, Sprout } from 'lucide-react';
import { CraftingEditor, SalvageEditor, RecycleEditor, UpgradeEditor, CategoryEditor, CATEGORY_OPTIONS } from '../components/admin/ItemCompositionEditor';

const AdminPage = () => {
    // Load all item images from assets/img/items folder
    const itemImages = import.meta.glob('../assets/img/items/*.png', { eager: true });

    const [editingItem, setEditingItem] = useState(null);
    const [error, setError] = useState(null);
    const [filterCategory, setFilterCategory] = useState('all');
    const [filterRarity, setFilterRarity] = useState('all');
    const [filteredItems, setFilteredItems] = useState([]);
    const [items, setItems] = useState([]);
    const [newItem, setNewItem] = useState({
        name: '',
        displayed_name: '',
        weight: '',
        stack_size: '',
        sell_price: '',
        seed_value: '',
        salvageable: false,
        salvages_into: [],
        craftable: false,
        crafted_from: [],
        rarity: '',
        upgradeable: false,
        upgrade_cost: [],
        upgrades_to: '',
        upgrades_to_display: '',
        upgrades_from: '',
        upgrades_from_display: '',
        category: [],
        recyclable: false, recycles_into: []
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOption, setSortOption] = useState('name-asc');

    const RARITY_COLORS = {
        common: 'lightgray',
        uncommon: 'limegreen',
        rare: 'skyblue',
        epic: 'magenta',
        legendary: 'gold'
    };

    // --- DATA & EFFECTS ---

    const filterAndSort = (data, search, sort, rarity, category) => {
        let result = [...data];

        // Filter
        if (search) {
            const lowerSearch = search.toLowerCase();
            result = result.filter(item =>
                (item.name && item.name.toLowerCase().includes(lowerSearch)) ||
                (item.displayed_name && item.displayed_name.toLowerCase().includes(lowerSearch))
            );
        }

        // Filter by Rarity
        if (rarity && rarity !== 'all') {
            result = result.filter(item => item.rarity === rarity);
        }

        // Filter by Category
        if (category && category !== 'all') {
            result = result.filter(item => {
                const cats = parseCategories(item.category);
                return cats.includes(category);
            });
        }

        // Sort
        if (sort === 'name-asc') {
            result.sort((a, b) => (a.displayed_name || a.name || '').localeCompare(b.displayed_name || b.name || ''));
        } else if (sort === 'name-desc') {
            result.sort((a, b) => (b.displayed_name || b.name || '').localeCompare(a.displayed_name || a.name || ''));
        } else if (sort === 'value-high') {
            result.sort((a, b) => (b.sell_price || 0) - (a.sell_price || 0));
        } else if (sort === 'value-low') {
            result.sort((a, b) => (a.sell_price || 0) - (b.sell_price || 0));
        }

        setFilteredItems(result);
    };

    const fetchItems = () => {
        fetch('/api/items')
            .then(res => res.json())
            .then(data => {
                if (data.data) {
                    setItems(data.data);
                    // Initial filter/sort
                    filterAndSort(data.data, searchTerm, sortOption, filterRarity, filterCategory);
                }
            })
            .catch(err => setError(err.message));
    };

    useEffect(() => {
        fetchItems();
    }, []);

    // --- HELPERS ---

    const calculateCraftCost = (item) => {
        if (!item.craftable || !item.crafted_from || !items.length) return 0;

        try {
            const components = typeof item.crafted_from === 'string'
                ? JSON.parse(item.crafted_from)
                : item.crafted_from;

            if (!Array.isArray(components)) return 0;

            return components.reduce((sum, component) => {
                // Support both new {name, count} and legacy "name" formats
                const compName = typeof component === 'string' ? component : component.name;
                const compCount = (typeof component === 'object' && component.count) ? component.count : 1;

                const comp = items.find(i => i.name === compName);
                return sum + ((comp ? (comp.seed_value || 0) : 0) * compCount);
            }, 0);
        } catch (e) {
            console.warn('Failed to calc craft cost for', item.name, e);
            return 0;
        }
    };

    const formatWeight = (input) => {
        const val = parseFloat(input);
        if (isNaN(val)) return '0.0';
        // If integer, ensure one decimal place (1 -> 1.0)
        // If float, keep as is to preserve precision (0.25 -> 0.25, 0.3 -> 0.3)
        if (Number.isInteger(val)) {
            return val.toFixed(1);
        }
        return val.toString();
    };

    const getItemImage = (itemName) => {
        const path = `../assets/img/items/${itemName}.png`;
        const mod = itemImages[path];
        return mod ? mod.default : null;
    };

    const parseCategories = (cat) => {
        try {
            const parsed = typeof cat === 'string' ? JSON.parse(cat || '[]') : (cat || []);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    };

    const parseComposition = (jsonOrArray) => {
        let arr = [];
        try {
            const parsed = typeof jsonOrArray === 'string' ? JSON.parse(jsonOrArray || '[]') : (jsonOrArray || []);
            if (Array.isArray(parsed)) {
                if (parsed.length > 0 && typeof parsed[0] === 'object') {
                    arr = parsed;
                } else {
                    arr = parsed.map(name => ({ name, count: 1 }));
                }
            }
        } catch (e) {
            console.warn("Failed to parse composition", jsonOrArray);
        }
        return arr;
    };

    // --- HANDLERS ---

    const handleCategoryFilterChange = (event) => {
        const val = event.value;
        setFilterCategory(val);
        filterAndSort(items, searchTerm, sortOption, filterRarity, val);
    };

    const handleCreate = () => {
        // Parse numbers and arrays
        const payload = {
            ...newItem,
            weight: parseFloat(newItem.weight) || 0,
            stack_size: parseInt(newItem.stack_size) || 0,
            sell_price: parseInt(newItem.sell_price) || 0,
            seed_value: parseInt(newItem.seed_value) || 0,
            crafted_from: newItem.crafted_from.filter(p => p.name),
            salvages_into: newItem.salvages_into.filter(p => p.name),
            rarity: newItem.rarity,
            upgradeable: newItem.upgradeable,
            upgrade_cost: newItem.upgrade_cost.filter(p => p.name),
            upgrades_to: newItem.upgrades_to,
            upgrades_to_display: newItem.upgrades_to_display,
            upgrades_from: newItem.upgrades_from,
            upgrades_from_display: newItem.upgrades_from_display,
            category: newItem.category,
            recyclable: newItem.recyclable,
            recycles_into: newItem.recycles_into.filter(p => p.name)
        };

        fetch('/api/items', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
            .then(res => res.json())
            .then(() => {
                setNewItem({
                    name: '', displayed_name: '', weight: '', stack_size: '',
                    sell_price: '', seed_value: '',
                    salvageable: false, salvages_into: [], craftable: false, crafted_from: [], rarity: '',
                    upgradeable: false, upgrade_cost: [], upgrades_to: '', upgrades_to_display: '', upgrades_from: '', upgrades_from_display: '',
                    category: [],
                    recyclable: false, recycles_into: []
                });
                fetchItems();
            })
            .catch(err => setError(err.message));
    };

    const handleDelete = (id) => {
        fetch(`/api/items/${id}`, {
            method: 'DELETE',
        })
            .then(res => res.json())
            .then(() => {
                fetchItems();
            })
            .catch(err => setError(err.message));
    };

    const handleRarityFilterChange = (event) => {
        const val = event.value;
        setFilterRarity(val);
        filterAndSort(items, searchTerm, sortOption, val, filterCategory);
    };

    const handleSearchChange = (event) => {
        const val = event.value;
        setSearchTerm(val);
        filterAndSort(items, val, sortOption, filterRarity, filterCategory);
    };

    const handleSortChange = (event) => {
        const val = event.value;
        setSortOption(val);
        filterAndSort(items, searchTerm, val, filterRarity, filterCategory);
    };

    const handleUpdate = () => {
        if (!editingItem) return;

        const payload = {
            ...editingItem,
            weight: parseFloat(editingItem.weight) || 0,
            stack_size: parseInt(editingItem.stack_size) || 0,
            sell_price: parseInt(editingItem.sell_price) || 0,
            seed_value: parseInt(editingItem.seed_value) || 0,
            crafted_from: editingItem.crafted_from.filter(p => p.name),
            salvages_into: editingItem.salvages_into.filter(p => p.name),
            rarity: editingItem.rarity,
            upgradeable: editingItem.upgradeable,
            upgrade_cost: editingItem.upgrade_cost.filter(p => p.name),
            upgrades_to: editingItem.upgrades_to,
            upgrades_to_display: editingItem.upgrades_to_display,
            upgrades_from: editingItem.upgrades_from,
            upgrades_from_display: editingItem.upgrades_from_display,
            category: editingItem.category,
            recyclable: editingItem.recyclable,
            recycles_into: editingItem.recycles_into.filter(p => p.name)
        };

        fetch(`/api/items/${editingItem.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
            .then(res => res.json())
            .then(() => {
                setEditingItem(null);
                fetchItems();
            })
            .catch(err => setError(err.message));
    };

    const startEditing = (item) => {
        setEditingItem({
            ...item,
            crafted_from: parseComposition(item.crafted_from),
            salvages_into: parseComposition(item.salvages_into),
            upgrade_cost: parseComposition(item.upgrade_cost),
            upgrades_to: item.upgrades_to || '',
            upgrades_to_display: item.upgrades_to_display || '',
            upgrades_from: item.upgrades_from || '',
            upgrades_from_display: item.upgrades_from_display || '',
            category: parseCategories(item.category),
            recycles_into: parseComposition(item.recycles_into)
        });
    };

    return (
        <Container width="100%" maxWidth="1100px" align="center">
            <View minWidth="600px" paddingBlock={12} gap={8}>

                {/* Header */}
                <View>
                    <Text variant="title-2" weight="bold">MANAGEMENT</Text>
                    <Text variant="body-2" color="neutral-faded">// CLASSIFIED - SECRET // : Research Workstation</Text>
                </View>

                {/* Create Item Form */}
                <Card>
                    <View padding={4} gap={4}>
                        <Text variant="title-6" bottom={4}>ADD NEW ITEM</Text>
                        <Divider />
                        <View gap={6}>
                            {/* Section: Name */}
                            <View gap={3}>
                                <Text variant="featured-3" color="primary">Name</Text>
                                <View direction="row" gap={3}>
                                    <View grow>
                                        <TextField
                                            placeholder="Internal Name"
                                            value={newItem.name}
                                            onChange={(e) => setNewItem({ ...newItem, name: e.value })}
                                        />
                                    </View>
                                    <View grow>
                                        <TextField
                                            placeholder="Displayed Name"
                                            value={newItem.displayed_name}
                                            onChange={(e) => setNewItem({ ...newItem, displayed_name: e.value })}
                                        />
                                    </View>
                                </View>
                            </View>

                            {/* Section: Values */}
                            <View gap={3}>
                                <Text variant="featured-3" color="primary">Values</Text>
                                <View direction="row" gap={3}>
                                    <View grow>
                                        <TextField
                                            placeholder="Sell Price ($)"
                                            value={newItem.sell_price}
                                            onChange={(e) => setNewItem({ ...newItem, sell_price: e.value })}
                                        />
                                    </View>
                                    <View grow>
                                        <TextField
                                            placeholder="SEQ"
                                            value={newItem.seed_value}
                                            onChange={(e) => setNewItem({ ...newItem, seed_value: e.value })}
                                        />
                                    </View>
                                </View>
                                <View direction="row" gap={3}>
                                    <View grow>
                                        <TextField
                                            placeholder="Weight"
                                            value={newItem.weight}
                                            onChange={(e) => setNewItem({ ...newItem, weight: e.value })}
                                        />
                                    </View>
                                    <View grow>
                                        <TextField
                                            placeholder="Stack Size"
                                            value={newItem.stack_size}
                                            onChange={(e) => setNewItem({ ...newItem, stack_size: e.value })}
                                        />
                                    </View>
                                    <View grow>
                                        <Select
                                            placeholder="Rarity"
                                            value={newItem.rarity}
                                            onChange={(e) => setNewItem({ ...newItem, rarity: e.value })}
                                            options={[
                                                { label: <span style={{ color: 'gray' }}>Common</span>, value: 'common' },
                                                { label: <span style={{ color: '#4ade80' }}>Uncommon</span>, value: 'uncommon' },
                                                { label: <span style={{ color: 'skyblue' }}>Rare</span>, value: 'rare' },
                                                { label: <span style={{ color: 'magenta' }}>Epic</span>, value: 'epic' },
                                                { label: <span style={{ color: 'gold' }}>Legendary</span>, value: 'legendary' },
                                            ]}
                                        />
                                    </View>
                                </View>
                            </View>

                            {/* Section: Categories */}
                            <View gap={3}>
                                <Text variant="featured-3" color="primary">Categories</Text>
                                <CategoryEditor
                                    value={newItem.category}
                                    onChange={(val) => setNewItem({ ...newItem, category: val })}
                                />
                            </View>

                            {/* Section: Crafting */}
                            <CraftingEditor
                                enabled={newItem.craftable}
                                onToggle={(val) => setNewItem({ ...newItem, craftable: val })}
                                items={newItem.crafted_from}
                                onItemsChange={(val) => setNewItem({ ...newItem, crafted_from: val })}
                            />

                            {/* Section: Recyclable */}
                            <RecycleEditor
                                enabled={newItem.recyclable}
                                onToggle={(val) => setNewItem({ ...newItem, recyclable: val })}
                                items={newItem.recycles_into}
                                onItemsChange={(val) => setNewItem({ ...newItem, recycles_into: val })}
                            />

                            {/* Section: Salvage */}
                            <SalvageEditor
                                enabled={newItem.salvageable}
                                onToggle={(val) => setNewItem({ ...newItem, salvageable: val })}
                                items={newItem.salvages_into}
                                onItemsChange={(val) => setNewItem({ ...newItem, salvages_into: val })}
                            />

                            {/* Section: Upgrades */}
                            <UpgradeEditor
                                enabled={newItem.upgradeable}
                                onToggle={(val) => setNewItem({ ...newItem, upgradeable: val })}
                                item={newItem}
                                onItemChange={setNewItem}
                            />

                            <Button onClick={handleCreate} color="primary" fullWidth>Add Item to Database</Button>
                        </View>
                    </View>
                </Card>

                <Divider />

                {/* Controls */}
                <View direction="row" gap={4} align="center">
                    <View grow>
                        <TextField
                            placeholder="Search items..."
                            value={searchTerm}
                            onChange={handleSearchChange}
                            iconStart={
                                <Text>🔍</Text>
                            }
                        />
                    </View>
                    <View width="200px">
                        <Select
                            value={filterCategory}
                            onChange={handleCategoryFilterChange}
                            options={[
                                { value: 'all', label: 'All Categories' },
                                ...CATEGORY_OPTIONS
                            ]}
                        />
                    </View>
                    <View width="200px">
                        <Select
                            value={filterRarity}
                            onChange={handleRarityFilterChange}
                            options={[
                                { value: 'all', label: 'All Rarities' },
                                { value: 'common', label: 'Common' },
                                { value: 'uncommon', label: 'Uncommon' },
                                { value: 'rare', label: 'Rare' },
                                { value: 'epic', label: 'Epic' },
                                { value: 'legendary', label: 'Legendary' },
                            ]}
                        />
                    </View>
                    <View width="200px">
                        <Select
                            value={sortOption}
                            onChange={handleSortChange}
                            options={[
                                { value: 'name-asc', label: 'Name (A-Z)' },
                                { value: 'name-desc', label: 'Name (Z-A)' },
                                { value: 'value-high', label: 'Value (High-Low)' },
                                { value: 'value-low', label: 'Value (Low-High)' },
                            ]}
                        />
                    </View>
                </View>

                {/* List of items */}
                <View gap={4}>
                    <Text variant="body-3" weight="bold" color="neutral-faded">{filteredItems.length} ITEMS FOUND</Text>
                    {filteredItems.map((item) => (
                        <Card key={item.id} backgroundColor="pink">
                            <View padding={2} direction="row" align="center" justify="space-between">
                                <View direction="row" gap={6} align="center">

                                    {/* Thumbnail */}
                                    <View
                                        width="64px"
                                        height="64px"
                                        borderRadius="medium"
                                        overflow="hidden"
                                        align="center"
                                        justify="center"
                                    >
                                        {getItemImage(item.name) ? (
                                            <img
                                                src={getItemImage(item.name)}
                                                alt={item.name}
                                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                            />
                                        ) : (
                                            <Text variant="caption-1" color="neutral-faded">No IMG</Text>
                                        )}
                                    </View>

                                    {/* Name and Attributes */}
                                    <View gap={1}>

                                        {/* Name */}
                                        <View direction="row" gap={2} align="center" style={{ flexWrap: 'wrap' }}>
                                            <Text weight="bold" variant="body-1">{item.displayed_name || item.name}</Text>

                                            {parseCategories(item.category).length > 0 && (
                                                <View direction="row" gap={1}>
                                                    {parseCategories(item.category).map((c, i) => (
                                                        <View key={i} backgroundColor="neutral-faded" paddingInline={1} borderRadius="small">
                                                            <Text variant="caption-1">{c}</Text>
                                                        </View>
                                                    ))}
                                                </View>
                                            )}
                                        </View>

                                        {/* Attributes */}
                                        <View direction="row" gap={4} align="center">
                                            <Tooltip text="Weight">
                                                {(attributes) => (
                                                    <View attributes={attributes} direction="row" gap={1} align="center">
                                                        <Weight size={14} color="gray" />
                                                        <Text variant="caption-1" color="neutral-faded">{formatWeight(item.weight)}</Text>
                                                    </View>
                                                )}
                                            </Tooltip>
                                            <View width="1px" height="12px" backgroundColor="neutral-faded" />
                                            <Tooltip text="Stack Size">
                                                {(attributes) => (
                                                    <View attributes={attributes} direction="row" gap={1} align="center">
                                                        <Layers size={14} color="gray" />
                                                        <Text variant="caption-1" color="neutral-faded">{item.stack_size}</Text>
                                                    </View>
                                                )}
                                            </Tooltip>
                                            {!!item.seed_value && (
                                                <>
                                                    <View width="1px" height="12px" backgroundColor="neutral-faded" />
                                                    <Tooltip text="Seeds">
                                                        {(attributes) => (
                                                            <View attributes={attributes} direction="row" gap={1} align="center">
                                                                <Sprout size={14} color="gray" />
                                                                <Text variant="caption-1" color="neutral-faded">{item.seed_value}</Text>
                                                            </View>
                                                        )}
                                                    </Tooltip>
                                                </>
                                            )}
                                        </View>

                                    </View>
                                </View>

                                {/* Price and Action buttons */}
                                <View direction="row" gap={3} align="center">
                                    <View backgroundColor="neutral-faded" borderRadius="medium" paddingInline={2} paddingBlock={1}>
                                        <Text variant="caption-1" weight="bold">${item.sell_price}</Text>
                                    </View>
                                    <Button variant="ghost" onClick={(e) => {
                                        e.stopPropagation();
                                        startEditing(item);
                                    }}>
                                        <Pencil size={18} />
                                    </Button>
                                    <Button variant="ghost" color="critical" onClick={(e) => {
                                        e.stopPropagation();
                                        console.log('Deleting item:', item.id);
                                        handleDelete(item.id);
                                    }}>
                                        <Trash2 size={18} style={{ pointerEvents: 'none' }} />
                                    </Button>
                                </View>
                            </View>
                        </Card>
                    ))}
                </View>

            </View>

            {/* Edit Modal Overlay */}
            {editingItem && (
                <Overlay active={!!editingItem} overflow="auto" onClose={() => setEditingItem(null)}>
                    <View
                        width="100%"
                        minHeight="100%"
                        align="center"
                        justify="center"
                        padding={10}
                    >
                        // Fits inside overlay to give us padding
                        <View
                            width="600px"
                            maxWidth="100%"
                            backgroundColor="elevation-base"
                            borderRadius="medium"
                            shadow="raised"
                            padding={6}
                        >

                            <View gap={6}>

                                <Text variant="title-6" bottom={4}>Edit Item</Text>

                                <Divider />

                                {/* Section: Name */}
                                <View gap={3}>
                                    <Text variant="featured-3" color="primary">Name</Text>
                                    <View direction="row" gap={3}>
                                        <View grow>
                                            <Text variant="body-3" weight="bold" bottom={1}>Internal ID</Text>
                                            <TextField
                                                placeholder="Internal Name (id)"
                                                value={editingItem.name}
                                                onChange={(e) => setEditingItem({ ...editingItem, name: e.value })}
                                            />
                                        </View>
                                        <View grow>
                                            <Text variant="body-3" weight="bold" bottom={1}>Displayed Name</Text>
                                            <TextField
                                                placeholder="Displayed Name"
                                                value={editingItem.displayed_name}
                                                onChange={(e) => setEditingItem({ ...editingItem, displayed_name: e.value })}
                                            />
                                        </View>
                                    </View>
                                </View>

                                {/* Section: Values */}
                                <View gap={3}>
                                    <Text variant="featured-3" color="primary">Values</Text>
                                    <View direction="row" gap={3}>
                                        <View grow>
                                            <Text variant="body-3" weight="bold" bottom={1}>Sell Price ($)</Text>
                                            <TextField
                                                placeholder="Sell Price"
                                                value={editingItem.sell_price}
                                                onChange={(e) => setEditingItem({ ...editingItem, sell_price: e.value })}
                                            />
                                        </View>
                                        <View grow>
                                            <Text variant="body-3" weight="bold" bottom={1}>SEQ</Text>
                                            <TextField
                                                placeholder="SEQ"
                                                value={editingItem.seed_value}
                                                onChange={(e) => setEditingItem({ ...editingItem, seed_value: e.value })}
                                            />
                                        </View>
                                    </View>
                                    <View direction="row" gap={3}>
                                        <View grow>
                                            <Text variant="body-3" weight="bold" bottom={1}>Weight</Text>
                                            <TextField
                                                placeholder="Weight"
                                                value={editingItem.weight}
                                                onChange={(e) => setEditingItem({ ...editingItem, weight: e.value })}
                                            />
                                        </View>
                                        <View grow>
                                            <Text variant="body-3" weight="bold" bottom={1}>Stack Size</Text>
                                            <TextField
                                                placeholder="Stack Size"
                                                value={editingItem.stack_size}
                                                onChange={(e) => setEditingItem({ ...editingItem, stack_size: e.value })}
                                            />
                                        </View>
                                        <View grow>
                                            <Text variant="body-3" weight="bold" bottom={1}>Rarity</Text>
                                            <Select
                                                placeholder="Rarity"
                                                value={editingItem.rarity || ''}
                                                onChange={(e) => setEditingItem({ ...editingItem, rarity: e.value })}
                                                options={[
                                                    { label: 'Common', value: 'common' },
                                                    { label: 'Uncommon', value: 'uncommon' },
                                                    { label: 'Rare', value: 'rare' },
                                                    { label: 'Epic', value: 'epic' },
                                                    { label: 'Legendary', value: 'legendary' },
                                                ]}
                                            />
                                        </View>
                                    </View>
                                </View>

                                {/* Section: Categories */}
                                <View gap={3}>
                                    <Text variant="featured-3" color="primary">Categories</Text>
                                    <CategoryEditor
                                        value={editingItem.category}
                                        onChange={(val) => setEditingItem({ ...editingItem, category: val })}
                                    />
                                </View>

                                {/* Section: Crafting */}
                                <CraftingEditor
                                    enabled={!!editingItem.craftable}
                                    onToggle={(val) => setEditingItem((prev) => ({ ...prev, craftable: val }))}
                                    items={editingItem.crafted_from}
                                    onItemsChange={(val) => setEditingItem({ ...editingItem, crafted_from: val })}
                                />

                                {/* Section: Recyclable */}
                                <RecycleEditor
                                    enabled={!!editingItem.recyclable}
                                    onToggle={(val) => setEditingItem((prev) => ({ ...prev, recyclable: val }))}
                                    items={editingItem.recycles_into}
                                    onItemsChange={(val) => setEditingItem({ ...editingItem, recycles_into: val })}
                                />

                                {/* Section: Salvage */}
                                <SalvageEditor
                                    enabled={!!editingItem.salvageable}
                                    onToggle={(val) => setEditingItem((prev) => ({ ...prev, salvageable: val }))}
                                    items={editingItem.salvages_into}
                                    onItemsChange={(val) => setEditingItem({ ...editingItem, salvages_into: val })}
                                />

                                {/* Section: Upgrades */}
                                <UpgradeEditor
                                    enabled={!!editingItem.upgradeable}
                                    onToggle={(val) => setEditingItem((prev) => ({ ...prev, upgradeable: val }))}
                                    item={editingItem}
                                    onItemChange={setEditingItem}
                                />

                                <View direction="row" gap={3} paddingTop={4} justify="end">
                                    <Button onClick={() => setEditingItem(null)}>Cancel</Button>
                                    <Button onClick={handleUpdate} color="primary">Save Changes</Button>
                                </View>
                            </View>
                        </View>
                    </View>
                </Overlay>
            )}

        </Container >
    );
};

export default AdminPage;
