import React, { useEffect, useState } from 'react';
import { View, Text, Container, Card, Divider, TextField, Button, Select, Checkbox } from 'reshaped';
import { Trash2, Pencil, Plus } from 'lucide-react';

const ItemCompositionEditor = ({ value, onChange, title }) => {
    const handleAdd = () => {
        onChange([...(value || []), { name: '', count: 1 }]);
    };

    const handleChange = (index, field, val) => {
        const newValue = [...(value || [])];
        newValue[index] = { ...newValue[index], [field]: val };
        onChange(newValue);
    };

    const handleRemove = (index) => {
        const newValue = [...(value || [])];
        newValue.splice(index, 1);
        onChange(newValue);
    };

    return (
        <View gap={3}>
            {title && <Text variant="body-3" weight="bold">{title}</Text>}
            {(value || []).map((item, index) => (
                <View key={index} direction="row" gap={3} align="end">
                    <View grow>
                        <TextField
                            placeholder="Component Name"
                            value={item.name}
                            onChange={(e) => handleChange(index, 'name', e.value)}
                        />
                    </View>
                    <View width="100px">
                        <TextField
                            type="number"
                            placeholder="Qty"
                            value={item.count}
                            onChange={(e) => handleChange(index, 'count', parseInt(e.value) || 0)}
                        />
                    </View>
                    <Button
                        onClick={() => handleRemove(index)}
                        variant="ghost"
                        color="critical"
                    >
                        <Trash2 size={18} />
                    </Button>
                </View>
            ))}
            <Button onClick={handleAdd} variant="outline" fullWidth icon={<Plus size={18} />}>
                Add Component
            </Button>
        </View>
    );
};

const AdminPage = () => {
    const [items, setItems] = useState([]);
    const [filteredItems, setFilteredItems] = useState([]);
    const [newItem, setNewItem] = useState({
        name: '', displayed_name: '', weight: '', stack_size: '',
        sell_price: '', base_value: '',
        salvageable: false, salvages_into: [], craftable: false, crafted_from: [], rarity: '',
        upgradeable: false, upgrade_cost: [], upgrades_to: '', upgrades_to_display: '', upgrades_from: '', upgrades_from_display: ''
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOption, setSortOption] = useState('name-asc');
    const [filterRarity, setFilterRarity] = useState('all');
    const [error, setError] = useState(null);
    const [editingItem, setEditingItem] = useState(null);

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

    const startEditing = (item) => {
        setEditingItem({
            ...item,
            crafted_from: parseComposition(item.crafted_from),
            salvages_into: parseComposition(item.salvages_into),
            upgrade_cost: parseComposition(item.upgrade_cost),
            upgrades_to: item.upgrades_to || '',
            upgrades_to_display: item.upgrades_to_display || '',
            upgrades_from: item.upgrades_from || '',
            upgrades_from_display: item.upgrades_from_display || ''
        });
    };

    const handleUpdate = () => {
        if (!editingItem) return;

        const payload = {
            ...editingItem,
            weight: parseFloat(editingItem.weight) || 0,
            stack_size: parseInt(editingItem.stack_size) || 0,
            sell_price: parseInt(editingItem.sell_price) || 0,
            base_value: parseInt(editingItem.base_value) || 0,
            crafted_from: editingItem.crafted_from.filter(p => p.name),
            salvages_into: editingItem.salvages_into.filter(p => p.name),
            rarity: editingItem.rarity,
            upgradeable: editingItem.upgradeable,
            upgrade_cost: editingItem.upgrade_cost.filter(p => p.name),
            upgrades_to: editingItem.upgrades_to,
            upgrades_to_display: editingItem.upgrades_to_display,
            upgrades_from: editingItem.upgrades_from,
            upgrades_from_display: editingItem.upgrades_from_display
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

    const fetchItems = () => {
        fetch('/api/items')
            .then(res => res.json())
            .then(data => {
                if (data.data) {
                    setItems(data.data);
                    // Initial filter/sort
                    filterAndSort(data.data, searchTerm, sortOption, filterRarity);
                }
            })
            .catch(err => setError(err.message));
    };

    useEffect(() => {
        fetchItems();
    }, []);

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (editingItem) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [editingItem]);

    // Filter and Sort logic
    const filterAndSort = (data, search, sort, rarity) => {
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

    // Handle changes
    const handleSearchChange = (event) => {
        const val = event.value;
        setSearchTerm(val);
        filterAndSort(items, val, sortOption, filterRarity);
    };

    const handleSortChange = (event) => {
        const val = event.value;
        setSortOption(val);
        filterAndSort(items, searchTerm, val, filterRarity);
    };

    const handleRarityFilterChange = (event) => {
        const val = event.value;
        setFilterRarity(val);
        filterAndSort(items, searchTerm, sortOption, val);
    };

    const handleCreate = () => {
        // Parse numbers and arrays
        const payload = {
            ...newItem,
            weight: parseFloat(newItem.weight) || 0,
            stack_size: parseInt(newItem.stack_size) || 0,
            sell_price: parseInt(newItem.sell_price) || 0,
            base_value: parseInt(newItem.base_value) || 0,
            crafted_from: newItem.crafted_from.filter(p => p.name),
            salvages_into: newItem.salvages_into.filter(p => p.name),
            rarity: newItem.rarity,
            upgradeable: newItem.upgradeable,
            upgrade_cost: newItem.upgrade_cost.filter(p => p.name),
            upgrades_to: newItem.upgrades_to,
            upgrades_to_display: newItem.upgrades_to_display,
            upgrades_from: newItem.upgrades_from,
            upgrades_from_display: newItem.upgrades_from_display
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
                    sell_price: '', base_value: '',
                    salvageable: false, salvages_into: [], craftable: false, crafted_from: [], rarity: '',
                    upgradeable: false, upgrade_cost: [], upgrades_to: '', upgrades_to_display: '', upgrades_from: '', upgrades_from_display: ''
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

    // Calculate craft cost relative to all items in current state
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
                return sum + ((comp ? (comp.base_value || 0) : 0) * compCount);
            }, 0);
        } catch (e) {
            console.warn('Failed to calc craft cost for', item.name, e);
            return 0;
        }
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
                                            placeholder="Internal Name (id)"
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
                                            placeholder="Base Value"
                                            value={newItem.base_value}
                                            onChange={(e) => setNewItem({ ...newItem, base_value: e.value })}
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

                            {/* Section: Crafting */}
                            <View gap={3}>
                                <View direction="row" align="center" gap={3}>
                                    <Text variant="featured-3" color="primary">Crafting</Text>
                                    <Checkbox
                                        name="new-craftable"
                                        checked={newItem.craftable}
                                        onChange={({ event }) => setNewItem({ ...newItem, craftable: event.target.checked })}
                                    >
                                        Craftable
                                    </Checkbox>
                                </View>
                                {newItem.craftable && (
                                    <ItemCompositionEditor
                                        title=""
                                        value={newItem.crafted_from}
                                        onChange={(val) => setNewItem({ ...newItem, crafted_from: val })}
                                    />
                                )}
                            </View>

                            {/* Section: Salvage */}
                            <View gap={3}>
                                <View direction="row" align="center" gap={3}>
                                    <Text variant="featured-3" color="primary">Salvage</Text>
                                    <Checkbox
                                        name="new-salvageable"
                                        checked={newItem.salvageable}
                                        onChange={({ event }) => setNewItem({ ...newItem, salvageable: event.target.checked })}
                                    >
                                        Salvageable
                                    </Checkbox>
                                </View>
                                {newItem.salvageable && (
                                    <ItemCompositionEditor
                                        title=""
                                        value={newItem.salvages_into}
                                        onChange={(val) => setNewItem({ ...newItem, salvages_into: val })}
                                    />
                                )}
                            </View>

                            {/* Section: Upgrades */}
                            <View gap={3}>
                                <View direction="row" align="center" gap={3}>
                                    <Text variant="featured-3" color="primary">Upgrades</Text>
                                    <Checkbox
                                        name="new-upgradeable"
                                        checked={newItem.upgradeable}
                                        onChange={({ event }) => setNewItem({ ...newItem, upgradeable: event.target.checked })}
                                    >
                                        Upgradeable
                                    </Checkbox>
                                </View>
                                {newItem.upgradeable && (
                                    <View gap={3}>
                                        <View direction="row" gap={3}>
                                            <View grow>
                                                <TextField
                                                    placeholder="Upgrade To Internal Name"
                                                    value={newItem.upgrades_to}
                                                    onChange={(e) => setNewItem({ ...newItem, upgrades_to: e.value })}
                                                />
                                            </View>
                                            <View grow>
                                                <TextField
                                                    placeholder="Upgrade To Display Name"
                                                    value={newItem.upgrades_to_display}
                                                    onChange={(e) => setNewItem({ ...newItem, upgrades_to_display: e.value })}
                                                />
                                            </View>
                                        </View>
                                        <View direction="row" gap={3}>
                                            <View grow>
                                                <TextField
                                                    placeholder="Upgrade From Internal Name"
                                                    value={newItem.upgrades_from}
                                                    onChange={(e) => setNewItem({ ...newItem, upgrades_from: e.value })}
                                                />
                                            </View>
                                            <View grow>
                                                <TextField
                                                    placeholder="Upgrade From Display Name"
                                                    value={newItem.upgrades_from_display}
                                                    onChange={(e) => setNewItem({ ...newItem, upgrades_from_display: e.value })}
                                                />
                                            </View>
                                        </View>
                                        <Text variant="body-3" weight="bold">Upgrade Cost</Text>
                                        <ItemCompositionEditor
                                            title=""
                                            value={newItem.upgrade_cost}
                                            onChange={(val) => setNewItem({ ...newItem, upgrade_cost: val })}
                                        />
                                    </View>
                                )}
                            </View>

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

                {/* List */}
                <View gap={3}>
                    <Text variant="body-3" weight="bold" color="neutral-faded">{filteredItems.length} ITEMS FOUND</Text>
                    {filteredItems.map((item) => (
                        <Card key={item.id}>
                            <View padding={3} direction="row" align="center" justify="space-between">
                                <View>
                                    <Text weight="bold" variant="body-1">{item.displayed_name || item.name}</Text>
                                    <Text variant="caption-1" color="neutral-faded">
                                        Weight: {item.weight} | Stack: {item.stack_size}
                                    </Text>

                                    {!!item.craftable && (
                                        <Text variant="caption-1" color="primary">
                                            Seed Required: {calculateCraftCost(item)}
                                        </Text>
                                    )}
                                    {!!item.base_value && (
                                        <Text variant="caption-1" color="primary">
                                            Seed Value: {item.base_value}
                                        </Text>
                                    )}
                                </View>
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
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.7)',
                    backdropFilter: 'blur(5px)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    zIndex: 1000,
                    overflowY: 'auto',
                    padding: '48px 0'
                }}>
                    <View
                        width="600px"
                        backgroundColor="elevation-base"
                        borderRadius="medium"
                        shadow="raised"
                        padding={6}
                        style={{ margin: 'auto' }}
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
                                        <Text variant="body-3" weight="bold" bottom={1}>Base Value</Text>
                                        <TextField
                                            placeholder="Base Value"
                                            value={editingItem.base_value}
                                            onChange={(e) => setEditingItem({ ...editingItem, base_value: e.value })}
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

                            {/* Section: Crafting */}
                            <View gap={3}>
                                <View direction="row" align="center" gap={3}>
                                    <Text variant="featured-3" color="primary">Crafting</Text>
                                    <Checkbox
                                        name="craftable"
                                        checked={!!editingItem.craftable}
                                        onChange={({ event }) => setEditingItem((prev) => ({ ...prev, craftable: event.target.checked }))}
                                    >
                                        Craftable
                                    </Checkbox>
                                </View>
                                {editingItem.craftable && (
                                    <ItemCompositionEditor
                                        title=""
                                        value={editingItem.crafted_from}
                                        onChange={(val) => setEditingItem({ ...editingItem, crafted_from: val })}
                                    />
                                )}
                            </View>

                            {/* Section: Salvage */}
                            <View gap={3}>
                                <View direction="row" align="center" gap={3}>
                                    <Text variant="featured-3" color="primary">Salvage</Text>
                                    <Checkbox
                                        name="salvageable"
                                        checked={!!editingItem.salvageable}
                                        onChange={({ event }) => setEditingItem((prev) => ({ ...prev, salvageable: event.target.checked }))}
                                    >
                                        Salvageable
                                    </Checkbox>
                                </View>
                                {editingItem.salvageable && (
                                    <ItemCompositionEditor
                                        title=""
                                        value={editingItem.salvages_into}
                                        onChange={(val) => setEditingItem({ ...editingItem, salvages_into: val })}
                                    />
                                )}
                            </View>

                            {/* Section: Upgrades */}
                            <View gap={3}>
                                <View direction="row" align="center" gap={3}>
                                    <Text variant="featured-3" color="primary">Upgrades</Text>
                                    <Checkbox
                                        name="upgradeable"
                                        checked={!!editingItem.upgradeable}
                                        onChange={({ event }) => setEditingItem((prev) => ({ ...prev, upgradeable: event.target.checked }))}
                                    >
                                        Upgradeable
                                    </Checkbox>
                                </View>
                                {editingItem.upgradeable && (
                                    <View gap={3}>
                                        <View direction="row" gap={3}>
                                            <View grow>
                                                <Text variant="body-3" weight="bold" bottom={1}>Upgrade To Internal Name</Text>
                                                <TextField
                                                    placeholder="ex. stitcher_2"
                                                    value={editingItem.upgrades_to}
                                                    onChange={(e) => setEditingItem({ ...editingItem, upgrades_to: e.value })}
                                                />
                                            </View>
                                            <View grow>
                                                <Text variant="body-3" weight="bold" bottom={1}>Upgrade To Display Name</Text>
                                                <TextField
                                                    placeholder="ex. Stitcher II"
                                                    value={editingItem.upgrades_to_display}
                                                    onChange={(e) => setEditingItem({ ...editingItem, upgrades_to_display: e.value })}
                                                />
                                            </View>
                                        </View>
                                        <View direction="row" gap={3}>
                                            <View grow>
                                                <Text variant="body-3" weight="bold" bottom={1}>Upgrade From Internal Name</Text>
                                                <TextField
                                                    placeholder="ex. stitcher_1"
                                                    value={editingItem.upgrades_from}
                                                    onChange={(e) => setEditingItem({ ...editingItem, upgrades_from: e.value })}
                                                />
                                            </View>
                                            <View grow>
                                                <Text variant="body-3" weight="bold" bottom={1}>Upgrade From Display Name</Text>
                                                <TextField
                                                    placeholder="ex. Stitcher I"
                                                    value={editingItem.upgrades_from_display}
                                                    onChange={(e) => setEditingItem({ ...editingItem, upgrades_from_display: e.value })}
                                                />
                                            </View>
                                        </View>
                                        <Text variant="body-3" weight="bold">Upgrade Cost</Text>
                                        <ItemCompositionEditor
                                            title=""
                                            value={editingItem.upgrade_cost}
                                            onChange={(val) => setEditingItem({ ...editingItem, upgrade_cost: val })}
                                        />
                                    </View>
                                )}
                            </View>

                            <View direction="row" gap={3} paddingTop={4} justify="end">
                                <Button onClick={() => setEditingItem(null)}>Cancel</Button>
                                <Button onClick={handleUpdate} color="primary">Save Changes</Button>
                            </View>
                        </View>
                    </View>
                </div>
            )}

        </Container>
    );
};

export default AdminPage;
